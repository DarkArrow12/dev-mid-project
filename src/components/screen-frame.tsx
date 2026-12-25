import { useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageArrival } from '@/components/page-arrival';
import { useWindowShape } from '@/components/use-window-shape';
import { colors, space } from '@/theme/theme';

interface ScreenFrameProps {
  /** The page's name, on the browser tab and for screen readers. Only pages with a route have one. */
  title?: string;
  /** Stands on the evening sky: above the content on a phone, beside it on a laptop. */
  header: ReactNode;
  children: ReactNode;
}

/** Every page: a dark sky with the header, and the content on white snow. */
export function ScreenFrame({ title, header, children }: ScreenFrameProps) {
  const main = useRef<HostInstance>(null);
  const { isBeside } = useWindowShape();
  const insets = useSafeAreaInsets();
  const sky = (
    <View style={[styles.sky, isBeside && styles.skyBeside, { paddingTop: insets.top }]}>
      {header}
    </View>
  );

  // The content keeps its place in this tree in both shapes. Otherwise React would build it again
  // when someone turns their phone, and a half-filled form would be empty.
  return (
    <View
      ref={main}
      role="main"
      aria-label={title}
      // PageArrival may focus it, the Tab key may not.
      tabIndex={-1}
      style={[styles.page, isBeside && styles.pageBeside]}
    >
      {title !== undefined && <PageArrival title={title} main={main} />}
      {isBeside && sky}
      <ScrollView
        style={isBeside && styles.side}
        contentContainerStyle={isBeside && styles.sideContent}
        keyboardShouldPersistTaps="handled"
      >
        {!isBeside && sky}
        <View style={[styles.content, { paddingBottom: insets.bottom + space.l }]}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.snow },
  pageBeside: { flexDirection: 'row' },
  sky: { backgroundColor: colors.ink },
  skyBeside: { flex: 1, minWidth: 0 },
  side: { width: '42%', maxWidth: 560, flexGrow: 0 },
  sideContent: { flexGrow: 1, justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: space.l,
    paddingHorizontal: space.l,
    paddingTop: space.m,
  },
});
