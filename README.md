# rn-fluid-lab

[![npm](https://img.shields.io/npm/v/@asaddevworld/fluid-lab)](https://www.npmjs.com/package/@asaddevworld/fluid-lab)

Gooey interactions for React Native, drawn with Skia and animated on the UI thread. **BlobField**: blobs with spring physics float in a box; drag one and the others are pulled along and merge into it, release and they spring apart; double tap to add more. **GooSlider**: a slider whose droplet thumb stretches when you drag fast and leaves a trail of drops that merge back. **BalanceSlider**: a two-sided slider where one blob weighs the sides and the labels grow with their share. **Goo**: the filter behind all three, ready for your own shapes.



<a href="https://github.com/asadDevWorld/rn-fluid-lab/blob/main/docs/demo.mp4"><img src="https://raw.githubusercontent.com/asadDevWorld/rn-fluid-lab/main/docs/demo.gif" width="300" alt="rn-fluid-lab demo" /></a>



_Demo recorded on the iOS Simulator from the example app, shown at 2x speed. Full video: [docs/demo.mp4](docs/demo.mp4)._

## Install

```bash
npm install @asaddevworld/fluid-lab @shopify/react-native-skia react-native-reanimated react-native-worklets react-native-gesture-handler
```

With Expo:

```bash
npx expo install @asaddevworld/fluid-lab @shopify/react-native-skia react-native-reanimated react-native-worklets react-native-gesture-handler
```

Requires React Native 0.76 or newer, Skia 2, Reanimated 4, and Gesture Handler 3. Follow their installation guides once (Babel plugin for Worklets, `GestureHandlerRootView` at the root).

## Setup

Wrap the app once:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Root />
    </GestureHandlerRootView>
  );
}
```

## Usage

```tsx
import { BalanceSlider, BlobField, GooSlider } from '@asaddevworld/fluid-lab';
import * as Haptics from 'expo-haptics';

const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

<BlobField count={6} max={10} onAdd={(n) => setCount(n)} haptics={tap} />

<GooSlider
  defaultValue={35}
  min={0}
  max={100}
  step={5}
  onChangeEnd={(volume) => save(volume)}
  haptics={(event) => event === 'tick' && Haptics.selectionAsync()}
/>

<BalanceSlider
  left="Work"
  right="Rest"
  leftColor="#2563EB"
  rightColor="#F97316"
  onChange={(rest) => setRestShare(rest)}
/>
```

Controlled slider:

```tsx
const [value, setValue] = useState(50);
<GooSlider value={value} onChange={setValue} />
```

Your own goo: draw any Skia shapes inside `Goo` and touching shapes melt into one body, filled with the gradient.

```tsx
import { Canvas, Circle } from '@shopify/react-native-skia';
import { Goo } from '@asaddevworld/fluid-lab';

<Canvas style={{ width: 300, height: 200 }}>
  <Goo width={300} height={200} colors={['#F97316', '#8B5CF6']}>
    <Circle cx={120} cy={100} r={40} color="#000" />
    <Circle cx={180} cy={100} r={30} color="#000" />
  </Goo>
</Canvas>
```

Haptics are a callback so the package does not depend on a haptics library. Wire them to `expo-haptics`, `react-native-haptic-feedback` or nothing.

## API

### `BlobField` props

| prop | type | default | description |
|---|---|---|---|
| `count` | `number` | `6` | Blobs on mount. |
| `max` | `number` | `10` | Most blobs a double tap can add up to. |
| `radius` | `number` | `34` | Base blob radius; seeded blobs vary from 0.8x to 1.3x. |
| `colors` | `string[]` | `['#F97316', '#EC4899', '#8B5CF6']` | Gradient clipped by the goo. |
| `blur` | `number` | `14` | Goo blur; larger merges blobs from further apart. |
| `width` | `number` | window width | Field width. |
| `height` | `number` | `480` | Field height. |
| `onAdd` | `(count) => void` | | Called after a double tap adds a blob, with the new count. |
| `haptics` | `(event: 'merge' \| 'add') => void` | | `merge` when two blobs cross the merge distance, `add` when a blob is added. |

### `GooSlider` props

| prop | type | default | description |
|---|---|---|---|
| `value` | `number` | | Controlled value. Applied when it changes and the slider is not being dragged. |
| `defaultValue` | `number` | `35` | Starting value when `value` is not set. |
| `min` | `number` | `0` | Lowest value. |
| `max` | `number` | `100` | Highest value. |
| `step` | `number` | `5` | On release the thumb springs to the nearest step. `0` turns snapping off. |
| `decimals` | `number` | `0` | Decimal places in the label inside the drop. |
| `showLabel` | `boolean` | `true` | Show the value inside the drop. |
| `colors` | `string[]` | `['#38BDF8', '#818CF8']` | Gradient of the fill, drop and trail. |
| `trackColor` | `string` | `'rgba(255,255,255,0.12)'` | Empty track colour. |
| `labelColor` | `string` | `'#FFFFFF'` | Label colour. |
| `width` | `number` | window width | Slider width. The track is inset 40 px on each side. |
| `height` | `number` | `160` | Slider height. |
| `onChange` | `(value) => void` | | Called while the thumb moves after a touch. |
| `onChangeEnd` | `(value) => void` | | Called on release with the value the thumb snaps to. |
| `haptics` | `(event: 'tick' \| 'settle') => void` | | `tick` when the value crosses a step while dragging, `settle` on release. |

### `BalanceSlider` props

| prop | type | default | description |
|---|---|---|---|
| `left` | `string` | required | Left side label. |
| `right` | `string` | required | Right side label. |
| `leftColor` | `string` | required | Track colour with the blob all the way left. |
| `rightColor` | `string` | required | Track colour with the blob all the way right. |
| `value` | `number` | | Controlled share of the right side, 0 to 1. |
| `defaultValue` | `number` | `0.5` | Starting share when `value` is not set. |
| `colors` | `string[]` | `['#F3F4F6', '#E5E7EB']` | Gradient of the blob and its track. |
| `labelColor` | `string` | `'#FFFFFF'` | Side label colour. |
| `percentColor` | `string` | `'#9AA0AB'` | Colour of the percentages under the track. |
| `showPercent` | `boolean` | `true` | Show the percentages. |
| `width` | `number` | window width | Slider width. The track is inset 56 px on each side. |
| `height` | `number` | `140` | Height of the track area. |
| `onChange` | `(value) => void` | | Called with the right side's share while the blob moves after a touch. |
| `onChangeEnd` | `(value) => void` | | Called on release. A release within 4% of the middle springs to 0.5. |
| `haptics` | `(event: 'tick' \| 'settle') => void` | | `tick` when the blob crosses the middle, `settle` on release. |

### `Goo` props

Use inside a Skia `Canvas`.

| prop | type | default | description |
|---|---|---|---|
| `width` | `number` | required | Width the gradient covers. |
| `height` | `number` | required | Height the gradient covers. |
| `colors` | `string[]` | required | Gradient, top left to bottom right, clipped by the goo shape. |
| `blur` | `number` | `12` | Blur radius; larger merges shapes from further apart. |
| `children` | `ReactNode` | required | Skia shapes to merge. Only their alpha matters. |

### Helpers

`clamp01(n)`, `toFraction(value, min, max)`, `fromFraction(fraction, min, max)` and `snapFraction(fraction, min, max, step)` are the slider maths, exported as worklets.

## How it works

- `Goo` is the goo filter: the shapes draw into a layer, a blur softens them, and a colour matrix pushes the alpha so soft edges snap back to hard ones. Touching circles read as one body. A gradient is clipped by the result.
- `BlobField` runs a small physics step every frame on the UI thread: attraction toward the held blob, repulsion when overlapping, drift to the centre, damping, and bouncing walls. The held blob follows the finger exactly; release gives it the finger's velocity. Double tap adds a blob on the UI thread too, so it never races the physics loop.
- `GooSlider` measures thumb velocity per frame to stretch the droplet and eases a chain of trail drops toward it.
- `BalanceSlider` mixes the track colour between the two sides and scales the labels with the share.

## Run the example

```bash
yarn
yarn example ios
```

The example has the three demos from the video: Blobs, Goo slider and Balance, with haptics wired through `expo-haptics`.

## Credits

Inspired by the metaball and fluid slider demos by Enzo Mangano at reactiive.io. Implemented from scratch for this package.

## License

MIT © Asad Ali
