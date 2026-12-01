import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  BalanceSlider,
  BlobField,
  GooSlider,
  clamp01,
  fromFraction,
  snapFraction,
  toFraction,
} from '../index';

describe('slider maths', () => {
  it('clamps to 0..1', () => {
    expect(clamp01(-0.2)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(1.7)).toBe(1);
  });

  it('maps values to fractions and back', () => {
    expect(toFraction(35, 0, 100)).toBeCloseTo(0.35);
    expect(toFraction(15, 10, 20)).toBeCloseTo(0.5);
    expect(toFraction(30, 10, 20)).toBe(1);
    expect(toFraction(5, 5, 5)).toBe(0);
    expect(fromFraction(0.25, 10, 50)).toBeCloseTo(20);
    expect(fromFraction(2, 0, 100)).toBe(100);
  });

  it('snaps to the nearest step', () => {
    // Default slider: 0..100 in steps of 5, the same as rounding to twentieths.
    expect(snapFraction(0.37, 0, 100, 5)).toBeCloseTo(0.35);
    expect(snapFraction(0.38, 0, 100, 5)).toBeCloseTo(0.4);
    expect(snapFraction(0.62, 0, 1, 0.25)).toBeCloseTo(0.5);
    expect(snapFraction(0.37, 0, 100, 0)).toBeCloseTo(0.37);
    expect(snapFraction(1.2, 0, 100, 5)).toBe(1);
  });
});

describe('components', () => {
  it('render without crashing', () => {
    render(
      <GestureHandlerRootView>
        <GooSlider width={320} />
        <BalanceSlider
          left="Work"
          right="Rest"
          leftColor="#2563EB"
          rightColor="#F97316"
          width={320}
        />
        <BlobField width={320} height={400} count={4} />
      </GestureHandlerRootView>
    );
    expect(screen.getByText('Work')).toBeTruthy();
    expect(screen.getByText('Rest')).toBeTruthy();
  });
});
