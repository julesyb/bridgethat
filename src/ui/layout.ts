import { useWindowDimensions } from 'react-native';

/**
 * Screen classes. Bridge That runs on small phones, big phones, foldables (nearly square inner screens),
 * every iPad size in either orientation, and desktop browsers.
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  return {
    width,
    height,
    /** iPad landscape, desktop: room for things side by side */
    wide: width >= 900,
    /** phone held sideways: short screen, so trim vertical space */
    short: height < 500,
    landscape: width > height,
  };
}
