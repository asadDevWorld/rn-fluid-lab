# Fluid Lab

Three gooey interactions for React Native, drawn with Skia and animated on the UI thread. **Blobs**: six blobs with spring physics float in a box; drag one and the others are pulled along and merge into it, release and they spring apart; double tap to add more. **Goo slider**: a slider whose droplet thumb stretches when you drag fast and leaves a trail of drops that merge back. **Balance**: a two-sided slider where one blob weighs the sides and the labels grow with their share.



https://github.com/user-attachments/assets/259d8528-f4f4-451e-9c3a-48d7a3c53cc6



_Demo recorded on the iOS Simulator: [docs/demo.mp4](docs/demo.mp4)._

## Run it

```bash
npm install
npx expo start
```

Expo SDK 58, React Native 0.88, React Native Skia 2, Reanimated 4, Gesture Handler 3.

## How it works

- `src/Goo.tsx` is the goo filter: the blobs draw into a layer, a blur softens them, and a colour matrix pushes the alpha so soft edges snap back to hard ones. Touching circles read as one body. A gradient is clipped by the result.
- `src/Blobs.tsx` runs a small physics step every frame: attraction toward the held blob, repulsion when overlapping, drift to the centre, damping, and bouncing walls. The held blob follows the finger exactly; release gives it the finger's velocity. A haptic fires when two blobs cross their merge distance.
- `src/GooSlider.tsx` measures thumb velocity per frame to stretch the droplet and eases a chain of trail drops toward it.
- `src/Balance.tsx` mixes the track colour between the two sides and scales the labels with the share.

## Credits

Inspired by the metaball and fluid slider demos by Enzo Mangano at reactiive.io. Implemented from scratch for this app.

## License

MIT © Asad Ali
