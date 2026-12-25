import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { PersonDisc } from '@/components/person-disc';
import { colors } from '@/theme/theme';

/** The part of the drawing we show. Every number below is a place in it, whatever the screen size. */
const VIEW = { top: 24, width: 390, height: 262 };

/** Where a person can stand: a point on a run, and how far up that run they arrive from. */
const spots = {
  onRed: { x: 250, y: 128, from: { x: 14, y: -42 } },
  onBlue: { x: 122, y: 190, from: { x: 58, y: -46 } },
  onGreen: { x: 334, y: 167, from: { x: -6, y: -46 } },
  nearStation: { x: 211, y: 236, from: { x: 18, y: -58 } },
} as const;

export interface PersonOnSlope {
  /** Empty: a dashed disc, for someone who isn't here yet. */
  name: string;
  spot: keyof typeof spots;
  isYou?: boolean;
}

const ARRIVAL_MS = 1300;
/** The arrival plays once per visit, not again on every page with a mountain. */
let hasArrived = false;

/** Goes from 0 to 1 once, while the friends ski to their spots. */
function useArrival(): Animated.Value {
  const [progress] = useState(() => new Animated.Value(hasArrived ? 1 : 0));

  useEffect(() => {
    if (hasArrived) return;
    hasArrived = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((isReduced) => {
      if (isReduced) return progress.setValue(1);
      Animated.timing(progress, {
        toValue: 1,
        duration: ARRIVAL_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    });
  }, [progress]);

  return progress;
}

/** A mountain drawn like a piste map, with people on it. It's a picture: screen readers skip it. */
export function SlopeScene({ people }: { people: PersonOnSlope[] }) {
  const arrival = useArrival();
  // Discs keep one size in the drawing, so they need the real width to be placed.
  const [width, setWidth] = useState(0);
  const scale = width / VIEW.width;

  return (
    <View
      aria-hidden
      style={styles.scene}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Mountain />
      {width > 0 &&
        people.map((person, index) => (
          <Marker key={person.spot} person={person} order={index} scale={scale} arrival={arrival} />
        ))}
    </View>
  );
}

interface MarkerProps {
  person: PersonOnSlope;
  order: number;
  scale: number;
  arrival: Animated.Value;
}

/** A person disc on a slope marker pole. */
function Marker({ person, order, scale, arrival }: MarkerProps) {
  const { x, y, from } = spots[person.spot];
  const discSize = Math.min(96, 40 * Math.max(1, scale * 0.85));
  const poleHeight = discSize * 0.5;

  const start = order * 0.12;
  const part = (outputRange: number[]) =>
    arrival.interpolate({
      inputRange: [start, start + 0.6],
      outputRange,
      easing: Easing.bezier(0.23, 1, 0.32, 1),
      extrapolate: 'clamp',
    });

  return (
    <Animated.View
      style={[
        styles.marker,
        {
          width: discSize,
          left: x * scale - discSize / 2,
          top: (y - VIEW.top) * scale - discSize - poleHeight,
          opacity: part([0, 1]),
          transform: [
            { translateX: part([from.x * scale, 0]) },
            { translateY: part([from.y * scale, 0]) },
          ],
        },
      ]}
    >
      <PersonDisc name={person.name} size={discSize} tone={person.isYou ? 'snow' : 'ink'} />
      <View style={[styles.pole, person.isYou && styles.yourPole, { height: poleHeight }]} />
    </Animated.View>
  );
}

function Mountain() {
  return (
    <Svg width="100%" height="100%" viewBox={`0 ${VIEW.top} ${VIEW.width} ${VIEW.height}`}>
      {/* Far mountains */}
      <Path
        d="M0 176 L34 150 L62 168 L104 126 L142 160 L176 138 L230 176 L390 120 V300 H0 Z"
        fill={colors.ridge}
      />
      {/* Our mountain, and its side in the shade */}
      <Path
        d="M0 236 L58 206 L96 188 L150 148 L188 124 L232 72 L262 44 L278 32 L300 54 L326 76 L352 84 L390 112 V300 H0 Z"
        fill={colors.snow}
      />
      <Path
        d="M278 32 L300 54 L326 76 L352 84 L390 112 V214 L352 176 L338 140 L314 122 L300 92 L286 74 Z"
        fill={colors.snowShadow}
      />
      <Path
        d="M150 148 L188 124 L232 72 L214 112 L188 146 L160 164 L128 196 L96 188 Z"
        fill={colors.snowShadow}
      />
      {/* The runs: their colours are their difficulty, as on every French piste map */}
      <Run
        d="M272 58 C250 92 214 104 196 132 C176 162 138 160 122 190 C108 220 150 244 196 262"
        color={colors.slopeBlue}
      />
      <Run
        d="M272 58 C276 84 256 96 250 128 C242 166 218 190 214 222 L204 262"
        color={colors.slopeRed}
      />
      <Run
        d="M272 58 C292 92 318 96 330 126 C344 164 330 192 300 210 C268 230 244 238 212 262"
        color={colors.slopeGreen}
      />
      {/* The lift stations where the runs start and end */}
      <Circle cx={272} cy={58} r={6} fill={colors.ink} />
      <Circle cx={204} cy={264} r={8} fill={colors.ink} />
    </Svg>
  );
}

function Run({ d, color }: { d: string; color: string }) {
  return <Path d={d} stroke={color} strokeWidth={5} strokeLinecap="round" fill="none" />;
}

const styles = StyleSheet.create({
  scene: { width: '100%', aspectRatio: VIEW.width / VIEW.height },
  marker: { position: 'absolute', alignItems: 'center' },
  pole: { width: 4, marginTop: -1, backgroundColor: colors.ink },
  yourPole: { backgroundColor: colors.marker },
});
