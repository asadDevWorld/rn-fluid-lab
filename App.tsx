import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Balance } from './src/Balance';
import { Blobs } from './src/Blobs';
import { GooSlider } from './src/GooSlider';

const TABS = ['Blobs', 'Goo slider', 'Balance'] as const;
type Tab = (typeof TABS)[number];

function Root() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('Blobs');
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <Text style={styles.title}>Fluid Lab</Text>
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, t === tab && styles.tabActive]}>
            <Text style={[styles.tabText, t === tab && styles.tabTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'Blobs' ? <Blobs /> : null}
      {tab === 'Goo slider' ? (
        <View style={styles.stack}>
          <GooSlider />
        </View>
      ) : null}
      {tab === 'Balance' ? (
        <ScrollView contentContainerStyle={styles.stack}>
          <Text style={styles.hint}>Slide the blob to weigh one side against the other.</Text>
          <Balance left="Coffee" right="Milk" leftColor="#92400E" rightColor="#F5F5F4" />
          <Balance left="Work" right="Rest" leftColor="#2563EB" rightColor="#F97316" />
          <Balance left="Bass" right="Treble" leftColor="#7C3AED" rightColor="#10B981" />
        </ScrollView>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Root />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, backgroundColor: '#07080B' },
  title: { color: '#F3F4F6', fontSize: 32, fontWeight: '800', letterSpacing: -0.5, paddingHorizontal: 24 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 24, marginVertical: 14 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 10, backgroundColor: '#15171D', alignItems: 'center' },
  tabActive: { backgroundColor: '#6C8CFF' },
  tabText: { color: '#9AA0AB', fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  stack: { gap: 18, paddingBottom: 40 },
  hint: { color: '#9AA0AB', fontSize: 13, paddingHorizontal: 24 },
});
