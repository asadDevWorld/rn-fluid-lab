import { useCallback, useState } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Canvas, Circle } from '@shopify/react-native-skia';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { runOnJS, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { Goo } from './Goo';

const { width: W } = Dimensions.get('window');
const H = 480;
const MAX = 10;
const R = 34;

interface Blob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

function seed(n: number): Blob[] {
  const list: Blob[] = [];
  for (let i = 0; i < n; i++) {
    list.push({ x: 60 + Math.random() * (W - 120), y: 60 + Math.random() * (H - 120), vx: 0, vy: 0, r: R * (0.8 + Math.random() * 0.5) });
  }
  return list;
}

export function Blobs() {
  const blobs = useSharedValue<Blob[]>(seed(6));
  const held = useSharedValue(-1);
  const finger = useSharedValue({ x: 0, y: 0 });
  const merged = useSharedValue(0);
  const [count, setCount] = useState(6);

  const haptic = useCallback(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined), []);

  useFrameCallback((frame) => {
    const dt = Math.min(0.032, (frame.timeSincePreviousFrame ?? 16) / 1000);
    const list = blobs.value.map((b) => ({ ...b }));
    const h = held.value;
    let merges = 0;
    for (let i = 0; i < list.length; i++) {
      const a = list[i]!;
      if (i === h) {
        a.x = finger.value.x;
        a.y = finger.value.y;
        a.vx = 0;
        a.vy = 0;
        continue;
      }
      let ax = 0;
      let ay = 0;
      // Soft pull toward the held blob.
      if (h >= 0) {
        const t = list[h]!;
        const dx = t.x - a.x;
        const dy = t.y - a.y;
        const d = Math.hypot(dx, dy) + 1;
        ax += (dx / d) * 220;
        ay += (dy / d) * 220;
      }
      // Repulsion when overlapping too much, so blobs rest touching rather than stacked.
      for (let j = 0; j < list.length; j++) {
        if (j === i) {
          continue;
        }
        const o = list[j]!;
        const dx = a.x - o.x;
        const dy = a.y - o.y;
        const d = Math.hypot(dx, dy) + 0.01;
        const rest = (a.r + o.r) * 0.95;
        if (d < rest) {
          const push = (rest - d) * 28;
          ax += (dx / d) * push;
          ay += (dy / d) * push;
        }
        if (j > i && d < a.r + o.r + 6) {
          merges += 1;
        }
      }
      // Gentle drift to the centre and damping.
      ax += (W / 2 - a.x) * 0.6;
      ay += (H / 2 - a.y) * 0.6;
      a.vx = (a.vx + ax * dt) * 0.92;
      a.vy = (a.vy + ay * dt) * 0.92;
      a.x += a.vx * dt * 60;
      a.y += a.vy * dt * 60;
      if (a.x < a.r) {
        a.x = a.r;
        a.vx = Math.abs(a.vx) * 0.6;
      } else if (a.x > W - a.r) {
        a.x = W - a.r;
        a.vx = -Math.abs(a.vx) * 0.6;
      }
      if (a.y < a.r) {
        a.y = a.r;
        a.vy = Math.abs(a.vy) * 0.6;
      } else if (a.y > H - a.r) {
        a.y = H - a.r;
        a.vy = -Math.abs(a.vy) * 0.6;
      }
    }
    if (merges > merged.value) {
      runOnJS(haptic)();
    }
    merged.value = merges;
    blobs.value = list;
  });

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      let best = -1;
      let bestD = Infinity;
      blobs.value.forEach((b, i) => {
        const d = Math.hypot(b.x - e.x, b.y - e.y);
        if (d < b.r * 1.6 && d < bestD) {
          best = i;
          bestD = d;
        }
      });
      held.value = best;
      finger.value = { x: e.x, y: e.y };
    },
    onUpdate: (e) => {
      'worklet';
      finger.value = { x: e.x, y: e.y };
    },
    onDeactivate: (e) => {
      'worklet';
      const h = held.value;
      if (h >= 0) {
        const list = blobs.value.map((b) => ({ ...b }));
        const b = list[h]!;
        b.vx = e.velocityX / 60;
        b.vy = e.velocityY / 60;
        blobs.value = list;
      }
      held.value = -1;
    },
    onFinalize: () => {
      'worklet';
      held.value = -1;
    },
  });

  const added = useCallback(
    (n: number) => {
      setCount(n);
      haptic();
    },
    [haptic]
  );

  // Add on the UI thread, where the frame callback also writes the list, so the two never race.
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onDeactivate: (e) => {
      'worklet';
      if (blobs.value.length >= MAX) {
        return;
      }
      blobs.value = [...blobs.value, { x: e.x, y: e.y, vx: 0, vy: 0, r: R }];
      runOnJS(added)(blobs.value.length);
    },
  });

  const gesture = useExclusiveGestures(doubleTap, pan);
  const circles = useDerivedValue(() => blobs.value);

  return (
    <View style={styles.root}>
      <Text style={styles.hint}>{`Drag a blob, the others follow. Double tap to add one. ${count} / ${MAX}`}</Text>
      <GestureDetector gesture={gesture}>
        <View style={{ width: W, height: H }}>
          <Canvas style={{ width: W, height: H }}>
            <Goo width={W} height={H} colors={['#F97316', '#EC4899', '#8B5CF6']} blur={14}>
              {Array.from({ length: MAX }, (_, i) => (
                <BlobCircle key={i} index={i} circles={circles} />
              ))}
            </Goo>
          </Canvas>
        </View>
      </GestureDetector>
    </View>
  );
}

function BlobCircle({ index, circles }: { index: number; circles: { value: Blob[] } }) {
  const cx = useDerivedValue(() => circles.value[index]?.x ?? -100);
  const cy = useDerivedValue(() => circles.value[index]?.y ?? -100);
  const r = useDerivedValue(() => circles.value[index]?.r ?? 0);
  return <Circle cx={cx} cy={cy} r={r} color="#000" />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hint: { color: '#9AA0AB', fontSize: 13, paddingHorizontal: 24, marginBottom: 8 },
});
