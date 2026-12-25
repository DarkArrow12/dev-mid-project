import { useWindowDimensions } from 'react-native';

/** From this width on there is room for the large title. */
const ROOMY_WIDTH = 900;
/** A phone on its side is wide enough to put two columns next to each other. */
const TURNED_PHONE_WIDTH = 640;

export function useWindowShape() {
  const { width, height } = useWindowDimensions();
  const isRoomy = width >= ROOMY_WIDTH;
  return {
    isRoomy,
    /** The sky stands beside the content instead of above it. */
    isBeside: isRoomy || (width >= TURNED_PHONE_WIDTH && width > height),
  };
}
