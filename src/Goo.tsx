import type { ReactNode } from 'react';
import {
  Blur,
  ColorMatrix,
  Group,
  LinearGradient,
  Paint,
  Rect,
  vec,
} from '@shopify/react-native-skia';

export interface GooProps {
  /** Width of the area the gradient covers. */
  width: number;
  /** Height of the area the gradient covers. */
  height: number;
  /** Gradient colours, drawn top left to bottom right and clipped by the goo shape. */
  colors: string[];
  /** Blur radius; larger merges blobs from further apart. Default 12. */
  blur?: number;
  /** Skia shapes to merge. Their colour does not matter, only their alpha. */
  children: ReactNode;
}

/**
 * The goo filter: draw blobs into a layer, blur it, then push the alpha channel so soft edges
 * snap back to hard ones. Overlapping blobs read as one body. A gradient is clipped by the result.
 */
export function Goo({ width, height, colors, blur = 12, children }: GooProps) {
  return (
    // Isolating layer so the gradient's srcIn only sees the goo shape.
    <Group layer={<Paint />}>
      {/* Sharpen: push alpha so the blurred edges snap back to hard ones. */}
      <Group
        layer={
          <Paint>
            <ColorMatrix
              matrix={[
                1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 24, -9,
              ]}
            />
          </Paint>
        }
      >
        <Group
          layer={
            <Paint>
              <Blur blur={blur} />
            </Paint>
          }
        >
          {children}
        </Group>
      </Group>
      <Rect x={0} y={0} width={width} height={height} blendMode="srcIn">
        <LinearGradient
          start={vec(0, 0)}
          end={vec(width, height)}
          colors={colors}
        />
      </Rect>
    </Group>
  );
}
