import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, RoundedRect } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { Goo } from './Goo';

const { width: W } = Dimensions.get('window');
const PAD = 56;
const TRACK = W - PAD * 2;
const H = 140;
const CY = H / 2;

/** A two-sided slider: one blob between two labels; the sides grow with their share. */
export function Balance({ left, right, leftColor, rightColor }: { left: string; right: string; leftColor: string; rightColor: string }) {
  const fraction = useSharedValue(0.5);
  const x = useDerivedValue(() => PAD + fraction.value * TRACK);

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
      if (Math.abs(fraction.value - 0.5) < 0.04) {
        fraction.value = withSpring(0.5, { damping: 18, stiffness: 200 });
      }
    },
  });

  const leftStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 + (1 - fraction.value) * 0.6 }], opacity: 0.5 + (1 - fraction.value) * 0.5 }));
  const rightStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 + fraction.value * 0.6 }], opacity: 0.5 + fraction.value * 0.5 }));
  const trackStyle = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(fraction.value, [0, 1], [leftColor, rightColor]) }));
  const leftPct = useDerivedValue(() => `${Math.round((1 - fraction.value) * 100)}%`);
  const rightPct = useDerivedValue(() => `${Math.round(fraction.value * 100)}%`);

  return (
    <View style={styles.root}>
      <View style={styles.labels}>
        <Animated.Text style={[styles.side, leftStyle]}>{left}</Animated.Text>
        <Animated.Text style={[styles.side, rightStyle]}>{right}</Animated.Text>
      </View>
      <GestureDetector gesture={pan}>
        <View style={{ width: W, height: H }}>
          <Animated.View style={[styles.track, trackStyle]} />
          <Canvas style={{ width: W, height: H }}>
            <Goo width={W} height={H} colors={['#F3F4F6', '#E5E7EB']} blur={9}>
              <RoundedRect x={PAD - 10} y={CY - 4} width={TRACK + 20} height={8} r={4} color="#000" />
              <Circle cx={x} cy={CY} r={26} color="#000" />
            </Goo>
          </Canvas>
        </View>
      </GestureDetector>
      <View style={styles.labels}>
        <Pct value={leftPct} />
        <Pct value={rightPct} />
      </View>
    </View>
  );
}

import { TextInput } from 'react-native';
import { useAnimatedProps } from 'react-native-reanimated';
const AnimatedInput = Animated.createAnimatedComponent(TextInput);
function Pct({ value }: { value: { value: string } }) {
  const props = useAnimatedProps(() => ({ text: value.value, defaultValue: value.value }));
  return <AnimatedInput editable={false} animatedProps={props} style={styles.pct} />;
}

const styles = StyleSheet.create({
  root: { alignItems: 'stretch' },
  labels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAD - 8 },
  side: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  track: { position: 'absolute', left: PAD - 10, top: CY - 4, width: TRACK + 20, height: 8, borderRadius: 4, opacity: 0.35 },
  pct: { color: '#9AA0AB', fontSize: 13, padding: 0, fontVariant: ['tabular-nums'] },
});
