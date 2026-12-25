import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ClockPort } from '@/api';

import { useServerClock } from './use-server-clock';

export function ServerStatus({ getClock }: { getClock: () => ClockPort }) {
  const { state, retry } = useServerClock(getClock);

  switch (state.status) {
    case 'loading':
      return <ActivityIndicator accessibilityLabel="Connecting to the server" />;
    case 'ready':
      return <Text style={styles.text}>Connected to the server</Text>;
    case 'failed':
      return (
        <View style={styles.failed}>
          <Text style={styles.text}>We can&apos;t reach the server right now.</Text>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.button}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  text: { fontSize: 16, color: '#1f2937' },
  failed: { alignItems: 'center', gap: 12 },
  button: {
    backgroundColor: '#1d4ed8',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
