import { useEffect } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { Canvas, Circle, RoundedRect } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Goo } from './Goo';
import { clamp01 } from './math';
import { useStableCallback } from './useStableCallback';

const PAD = 56;
const SPRING = { damping: 18, stiffness: 200 };
const DEFAULT_COLORS = ['#F3F4F6', '#E5E7EB'];

const AnimatedInput = Animated.createAnimatedComponent(TextInput);

/** `tick`: the blob crossed the middle while dragging. `settle`: the finger lifted. */
export type BalanceSliderHapticEvent = 'tick' | 'settle';

export interface BalanceSliderProps {
  /** Label of the left side. */
  left: string;
  /** Label of the right side. */
  right: string;
  /** Track colour when the blob is all the way left. */
  leftColor: string;
  /** Track colour when the blob is all the way right. */
  rightColor: string;
  /** Controlled share of the right side, 0..1. Applied when it changes and the slider is idle. */
  value?: number;
  /** Starting share of the right side when `value` is not set. Default 0.5. */
  defaultValue?: number;
  /** Gradient colours of the blob and its track. Default `['#F3F4F6', '#E5E7EB']`. */
  colors?: string[];
  /** Colour of the side labels. Default `'#FFFFFF'`. */
  labelColor?: string;
  /** Colour of the percentages under the track. Default `'#9AA0AB'`. */
  percentColor?: string;
  /** Show the percentages under the track. Default true. */
  showPercent?: boolean;
  /** Width of the slider. Default the window width. */
  width?: number;
  /** Height of the track area. Default 140. */
  height?: number;
  /** Called with the right side's share (0..1) while the blob moves after a touch. */
  onChange?: (value: number) => void;
  /** Called on release with the share the blob settles at. */
  onChangeEnd?: (value: number) => void;
  /** Called on haptic moments; wire it to your haptics library. */
  haptics?: (event: BalanceSliderHapticEvent) => void;
}

/** A two-sided slider: one blob between two labels; the sides grow with their share. */
export function BalanceSlider({
  left,
  right,
  leftColor,
  rightColor,
  value,
  defaultValue = 0.5,
  colors = DEFAULT_COLORS,
  labelColor = '#FFFFFF',
  percentColor = '#9AA0AB',
  showPercent = true,
  width,
  height = 140,
  onChange,
  onChangeEnd,
  haptics,
}: BalanceSliderProps) {
  const window = useWindowDimensions();
  const W = width ?? window.width;
  const H = height;
  const CY = H / 2;
  const TRACK = W - PAD * 2;

  const emitChange = useStableCallback(onChange);
  const emitChangeEnd = useStableCallback(onChangeEnd);
  const emitHaptic = useStableCallback(haptics);

  const fraction = useSharedValue(clamp01(value ?? defaultValue));
  // `pressed` while the finger is down; `active` until the release spring settles.
  const pressed = useSharedValue(false);
  const active = useSharedValue(false);
  const x = useDerivedValue(() => PAD + fraction.value * TRACK);

  useEffect(() => {
    if (value === undefined || active.value) {
      return;
    }
    fraction.value = withSpring(clamp01(value), SPRING);
  }, [value, active, fraction]);

  useAnimatedReaction(
    () => fraction.value,
    (f, prev) => {
      if (!active.value || prev === null || f === prev) {
        return;
      }
      scheduleOnRN(emitChange, f);
      if (pressed.value && f >= 0.5 !== prev >= 0.5) {
        scheduleOnRN(emitHaptic, 'tick');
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
      let target = fraction.value;
      if (Math.abs(fraction.value - 0.5) < 0.04) {
        target = 0.5;
        fraction.value = withSpring(0.5, SPRING, (finished) => {
          if (finished) {
            active.value = false;
          }
        });
      } else {
        active.value = false;
      }
      scheduleOnRN(emitChangeEnd, target);
      scheduleOnRN(emitHaptic, 'settle');
    },
  });

  const leftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.8 + (1 - fraction.value) * 0.6 }],
    opacity: 0.5 + (1 - fraction.value) * 0.5,
  }));
  const rightStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.8 + fraction.value * 0.6 }],
    opacity: 0.5 + fraction.value * 0.5,
  }));
  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      fraction.value,
      [0, 1],
      [leftColor, rightColor]
    ),
  }));
  const leftPct = useDerivedValue(
    () => `${Math.round((1 - fraction.value) * 100)}%`
  );
  const rightPct = useDerivedValue(
    () => `${Math.round(fraction.value * 100)}%`
  );

  return (
    <View style={styles.root}>
      <View style={styles.labels}>
        <Animated.Text style={[styles.side, { color: labelColor }, leftStyle]}>
          {left}
        </Animated.Text>
        <Animated.Text style={[styles.side, { color: labelColor }, rightStyle]}>
          {right}
        </Animated.Text>
      </View>
      <GestureDetector gesture={pan}>
        <View style={{ width: W, height: H }}>
          <Animated.View
            style={[
              styles.track,
              { top: CY - 4, width: TRACK + 20 },
              trackStyle,
            ]}
          />
          <Canvas style={{ width: W, height: H }}>
            <Goo width={W} height={H} colors={colors} blur={9}>
              <RoundedRect
                x={PAD - 10}
                y={CY - 4}
                width={TRACK + 20}
                height={8}
                r={4}
                color="#000"
              />
              <Circle cx={x} cy={CY} r={26} color="#000" />
            </Goo>
          </Canvas>
        </View>
      </GestureDetector>
      {showPercent ? (
        <View style={styles.labels}>
          <Pct value={leftPct} color={percentColor} />
          <Pct value={rightPct} color={percentColor} />
        </View>
      ) : null}
    </View>
  );
}

function Pct({ value, color }: { value: SharedValue<string>; color: string }) {
  const props = useAnimatedProps(() => ({
    text: value.value,
    defaultValue: value.value,
  }));
  return (
    <AnimatedInput
      editable={false}
      animatedProps={props}
      style={[styles.pct, { color }]}
    />
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'stretch' },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: PAD - 8,
  },
  side: { fontSize: 22, fontWeight: '800' },
  track: {
    position: 'absolute',
    left: PAD - 10,
    height: 8,
    borderRadius: 4,
    opacity: 0.35,
  },
  pct: { fontSize: 13, padding: 0, fontVariant: ['tabular-nums'] },
});
