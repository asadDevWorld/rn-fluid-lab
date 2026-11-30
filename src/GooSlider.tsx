import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, RoundedRect } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';
import { TextInput } from 'react-native';
import { Goo } from './Goo';

const { width: W } = Dimensions.get('window');
const PAD = 40;
const TRACK = W - PAD * 2;
const H = 160;
const CY = H / 2;
const TRAIL = 6;

const AnimatedText = Animated.createAnimatedComponent(TextInput);

/** A slider whose thumb is a droplet that stretches when dragged fast and leaves a merging trail. */
export function GooSlider() {
  const fraction = useSharedValue(0.35);
  const x = useDerivedValue(() => PAD + fraction.value * TRACK);
  const velocity = useSharedValue(0);
  const lastX = useSharedValue(x.value);
  const trail = useSharedValue<number[]>(Array.from({ length: TRAIL }, () => x.value));
  const stretch = useSharedValue(0);

  useFrameCallback(() => {
    const dx = x.value - lastX.value;
    lastX.value = x.value;
    velocity.value = velocity.value * 0.8 + dx * 0.2;
    stretch.value = Math.min(1, Math.abs(velocity.value) / 14);
    // Each trail drop eases toward the one ahead of it.
    const t = trail.value.slice();
    let ahead = x.value;
    for (let i = 0; i < t.length; i++) {
      t[i] = (t[i] ?? ahead) + (ahead - (t[i] ?? ahead)) * 0.28;
      ahead = t[i]!;
    }
    trail.value = t;
  });

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      fraction.value = Math.min(1, Math.max(0, (e.x - PAD) / TRACK));
    },
    onUpdate: (e) => {
      'worklet';
      fraction.value = Math.min(1, Math.max(0, (e.x - PAD) / TRACK));
    },
    onFinalize: () => {
      'worklet';
      fraction.value = withSpring(Math.round(fraction.value * 20) / 20, { damping: 18, stiffness: 180 });
    },
  });

  const fillWidth = useDerivedValue(() => Math.max(0, x.value - PAD));
  const thumbRx = useDerivedValue(() => 22 + stretch.value * 16);
  const thumbRy = useDerivedValue(() => 22 - stretch.value * 6);
  const label = useAnimatedProps(() => {
    const v = Math.round(fraction.value * 100);
    return { text: `${v}`, defaultValue: `${v}` };
  });
  const labelStyle = useDerivedValue(() => x.value - 24);
  const labelAnimated = useAnimatedProps(() => ({}));
  void labelAnimated;

  return (
    <View style={styles.root}>
      <Text style={styles.hint}>Drag fast and watch the droplet stretch and trail.</Text>
      <GestureDetector gesture={pan}>
        <View style={{ width: W, height: H }}>
          <Canvas style={{ width: W, height: H }}>
            <RoundedRect x={PAD} y={CY - 5} width={TRACK} height={10} r={5} color="rgba(255,255,255,0.12)" />
            <Goo width={W} height={H} colors={['#38BDF8', '#818CF8']} blur={10}>
              <RoundedRect x={PAD} y={CY - 5} width={fillWidth} height={10} r={5} color="#000" />
              {Array.from({ length: TRAIL }, (_, i) => (
                <TrailDrop key={i} index={i} trail={trail} />
              ))}
              <Drop cx={x} rx={thumbRx} ry={thumbRy} />
            </Goo>
          </Canvas>
          <LabelAt x={labelStyle} props={label} />
        </View>
      </GestureDetector>
    </View>
  );
}

function Drop({ cx, rx, ry }: { cx: { value: number }; rx: { value: number }; ry: { value: number } }) {
  // An ellipse approximated by a circle whose radius follows the stretch; Goo smooths the shape.
  const r = useDerivedValue(() => (rx.value + ry.value) / 2);
  const cx2 = useDerivedValue(() => cx.value - (rx.value - ry.value) * 0.9);
  const r2 = useDerivedValue(() => ry.value * 0.8);
  return (
    <>
      <Circle cx={cx} cy={CY} r={r} color="#000" />
      <Circle cx={cx2} cy={CY} r={r2} color="#000" />
    </>
  );
}

function TrailDrop({ index, trail }: { index: number; trail: { value: number[] } }) {
  const cx = useDerivedValue(() => trail.value[index] ?? 0);
  const r = 14 - index * 1.8;
  return <Circle cx={cx} cy={CY} r={r} color="#000" />;
}

function LabelAt({ x, props }: { x: { value: number }; props: ReturnType<typeof useAnimatedProps> }) {
  const style = useAnimatedStyleFrom(x);
  return <AnimatedText editable={false} animatedProps={props} style={[styles.label, style]} />;
}

import { useAnimatedStyle } from 'react-native-reanimated';
function useAnimatedStyleFrom(x: { value: number }) {
  return useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hint: { color: '#9AA0AB', fontSize: 13, paddingHorizontal: 24, marginBottom: 8 },
  label: { position: 'absolute', top: CY - 12, width: 48, textAlign: 'center', color: '#FFFFFF', fontWeight: '800', fontSize: 15, padding: 0 },
});
