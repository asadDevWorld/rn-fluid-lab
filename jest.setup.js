/* global jest */
// Gesture Handler's Jest mock asks Worklets for the UI runtime, which the web build used
// under Jest does not provide. Returning undefined keeps the rest of the mock working.
jest.mock('react-native-worklets', () => {
  const actual = jest.requireActual('react-native-worklets');
  return { ...actual, getUIRuntimeHolder: () => undefined };
});
// Skia needs a native module under Jest. The tests cover the slider maths and that each component
// mounts, so a light stand-in is enough: every Skia component renders as a View.
jest.mock('@shopify/react-native-skia', () => {
  const { View } = jest.requireActual('react-native');
  return new Proxy(
    { vec: (x, y) => ({ x, y }) },
    { get: (target, prop) => (prop in target ? target[prop] : View) }
  );
});
require('react-native-reanimated').setUpTests();
require('react-native-gesture-handler/jestSetup');
