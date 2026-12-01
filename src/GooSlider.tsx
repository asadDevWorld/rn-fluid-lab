import { useEffect } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { Canvas, Circle, RoundedRect } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Goo } from './Goo';
import { clamp01, fromFraction, snapFraction, toFraction } from './math';
import { useStableCallback } from './useStableCallback';

const PAD = 40;
const TRAIL = 6;
const SPRING = { damping: 18, stiffness: 180 };
const DEFAULT_COLORS = ['#38BDF8', '#818CF8'];

const AnimatedText = Animated.createAnimatedComponent(TextInput);

/** `tick`: the value crossed a step while dragging. `settle`: the finger lifted. */
export type GooSliderHapticEvent = 'tick' | 'settle';

export interface GooSliderProps {
  /** Controlled value. Applied when it changes and the slider is not being dragged. */
  value?: number;
  /** Starting value when `value` is not set. Default 35. */
  defaultValue?: number;
  /** Lowest value. Default 0. */
  min?: number;
  /** Highest value. Default 100. */
  max?: number;
  /** On release the thumb springs to the nearest step. 0 turns snapping off. Default 5. */
  step?: number;
  /** Decimal places in the label inside the drop. Default 0. */
  decimals?: number;
  /** Show the value inside the drop. Default true. */
  showLabel?: boolean;
  /** Gradient colours of the fill, drop and trail. Default `['#38BDF8', '#818CF8']`. */
  colors?: string[];
  /** Colour of the empty track. Default `'rgba(255,255,255,0.12)'`. */
  trackColor?: string;
  /** Colour of the label. Default `'#FFFFFF'`. */
  labelColor?: string;
  /** Width of the slider. Default the window width. */
  width?: number;
  /** Height of the slider. Default 160. */
  height?: number;
  /** Called with the current value while the thumb moves after a touch. */
  onChange?: (value: number) => void;
  /** Called on release with the value the thumb snaps to. */
  onChangeEnd?: (value: number) => void;
  /** Called on haptic moments; wire it to your haptics library. */
  haptics?: (event: GooSliderHapticEvent) => void;
}

/** A slider whose thumb is a droplet that stretches when dragged fast and leaves a merging trail. */
export function GooSlider({
  value,
  defaultValue = 35,
  min = 0,
  max = 100,
  step = 5,
  decimals = 0,
  showLabel = true,
  colors = DEFAULT_COLORS,
  trackColor = 'rgba(255,255,255,0.12)',
  labelColor = '#FFFFFF',
  width,
  height = 160,
  onChange,
  onChangeEnd,
  haptics,
}: GooSliderProps) {
  const window = useWindowDimensions();
  const W = width ?? window.width;
  const H = height;
  const CY = H / 2;
  const TRACK = W - PAD * 2;

  const emitChange = useStableCallback(onChange);
  const emitChangeEnd = useStableCallback(onChangeEnd);
  const emitHaptic = useStableCallback(haptics);

  const fraction = useSharedValue(toFraction(value ?? defaultValue, min, max));
  // `pressed` while the finger is down; `active` until the release spring settles.
  const pressed = useSharedValue(false);
  const active = useSharedValue(false);
  const x = useDerivedValue(() => PAD + fraction.value * TRACK);
  const velocity = useSharedValue(0);
  const lastX = useSharedValue(x.value);
  const trail = useSharedValue<number[]>(
    Array.from({ length: TRAIL }, () => x.value)
  );
  const stretch = useSharedValue(0);

  useEffect(() => {
    if (value === undefined || active.value) {
      return;
    }
    fraction.value = withSpring(toFraction(value, min, max), SPRING);
  }, [value, min, max, active, fraction]);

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

  useAnimatedReaction(
    () => fraction.value,
    (f, prev) => {
      if (!active.value || prev === null || f === prev) {
        return;
      }
      scheduleOnRN(emitChange, fromFraction(f, min, max));
      if (pressed.value && step > 0) {
        const a = Math.round((f * (max - min)) / step);
        const b = Math.round((prev * (max - min)) / step);
        if (a !== b) {
          scheduleOnRN(emitHaptic, 'tick');
        }
      }
    }
  );

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      pressed.value = true;
      active.value = true;
      fraction.value = clamp01((e.x - PAD) / TRACK);
    },
    onUpdate: (e) => {
      'worklet';
      fraction.value = clamp01((e.x - PAD) / TRACK);
    },
    onFinalize: () => {
      'worklet';
      pressed.value = false;
      const target = snapFraction(fraction.value, min, max, step);
      fraction.value = withSpring(target, SPRING, (finished) => {
        if (finished) {
          active.value = false;
        }
      });
      scheduleOnRN(emitChangeEnd, fromFraction(target, min, max));
      scheduleOnRN(emitHaptic, 'settle');
    },
  });

  const fillWidth = useDerivedValue(() => Math.max(0, x.value - PAD));
  const thumbRx = useDerivedValue(() => 22 + stretch.value * 16);
  const thumbRy = useDerivedValue(() => 22 - stretch.value * 6);
  const label = useAnimatedProps(() => {
    const p = 10 ** decimals;
    const v = Math.round(fromFraction(fraction.value, min, max) * p) / p;
    const text = v.toFixed(decimals);
    return { text, defaultValue: text };
  });
  const labelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - 24 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width: W, height: H }}>
        <Canvas style={{ width: W, height: H }}>
          <RoundedRect
            x={PAD}
            y={CY - 5}
            width={TRACK}
            height={10}
            r={5}
            color={trackColor}
          />
          <Goo width={W} height={H} colors={colors} blur={10}>
            <RoundedRect
              x={PAD}
              y={CY - 5}
              width={fillWidth}
              height={10}
              r={5}
              color="#000"
            />
            {Array.from({ length: TRAIL }, (_, i) => (
              <TrailDrop key={i} index={i} trail={trail} cy={CY} />
            ))}
            <Drop cx={x} cy={CY} rx={thumbRx} ry={thumbRy} />
          </Goo>
        </Canvas>
        {showLabel ? (
          <AnimatedText
            editable={false}
            animatedProps={label}
            style={[
              styles.label,
              { top: CY - 12, color: labelColor },
              labelStyle,
            ]}
          />
        ) : null}
      </View>
    </GestureDetector>
  );
}

function Drop({
  cx,
  cy,
  rx,
  ry,
}: {
  cx: { value: number };
  cy: number;
  rx: { value: number };
  ry: { value: number };
}) {
  // An ellipse approximated by a circle whose radius follows the stretch; Goo smooths the shape.
  const r = useDerivedValue(() => (rx.value + ry.value) / 2);
  const cx2 = useDerivedValue(() => cx.value - (rx.value - ry.value) * 0.9);
  const r2 = useDerivedValue(() => ry.value * 0.8);
  return (
    <>
      <Circle cx={cx} cy={cy} r={r} color="#000" />
      <Circle cx={cx2} cy={cy} r={r2} color="#000" />
    </>
  );
}

function TrailDrop({
  index,
  trail,
  cy,
}: {
  index: number;
  trail: { value: number[] };
  cy: number;
}) {
  const cx = useDerivedValue(() => trail.value[index] ?? 0);
  const r = 14 - index * 1.8;
  return <Circle cx={cx} cy={cy} r={r} color="#000" />;
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    width: 48,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 15,
    padding: 0,
  },
});
