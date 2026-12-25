import { StyleSheet, Text, View } from 'react-native';

import { getBackend } from '@/api';
import { ServerStatus } from '@/features/server-status/server-status';

const getClock = () => getBackend().clock;

export default function HomeScreen() {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Find your friends on the mountain
      </Text>
      <ServerStatus getClock={getClock} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 24 },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center', color: '#111827' },
});
