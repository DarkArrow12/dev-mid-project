import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useWindowShape } from '@/components/use-window-shape';
import { colors, space, type } from '@/theme/theme';

import { SlopeScene, type PersonOnSlope } from './slope-scene';

interface SlopeHeaderProps {
  title: string;
  people: PersonOnSlope[];
  /** A link above the title. */
  link?: ReactNode;
}

/** The page title in the evening sky above the mountain. */
export function SlopeHeader({ title, people, link }: SlopeHeaderProps) {
  const { isBeside, isRoomy } = useWindowShape();
  return (
    <View style={isBeside && styles.beside}>
      <View style={[styles.text, isRoomy && styles.textRoomy]}>
        {link}
        <Text role="heading" style={[styles.title, isRoomy && styles.titleRoomy]}>
          {title}
        </Text>
      </View>
      <View style={!isBeside && styles.sceneUnderTitle}>
        <SlopeScene people={people} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  beside: { flex: 1, justifyContent: 'space-between', overflow: 'hidden' },
  text: { paddingHorizontal: space.l, paddingTop: space.l, zIndex: 1 },
  textRoomy: { paddingHorizontal: space.xxl, paddingTop: space.xxl },
  title: { ...type.hero, color: colors.snow },
  titleRoomy: type.heroRoomy,
  // The drawing starts with a little empty sky, so the title may stand in it.
  sceneUnderTitle: { marginTop: -space.s },
});
