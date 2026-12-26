import { useEffect, useRef, useState } from 'react';
import { Alert, Dimensions, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Frog } from '@/components/Frog';

type Fly = { id: number; x: number; y: number };
const { height } = Dimensions.get('window');

export default function Play() {
  const { lives: first } = useLocalSearchParams<{ lives: string }>();
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(Number(first ?? 3));
  const [flies, setFlies] = useState<Fly[]>([]);
  const next = useRef(1);
  const lane = useRef(1);
  const x = useSharedValue(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFlies((all) => {
        const moved = all.map((f) => ({ ...f, y: f.y + 0.04 }));
        const caught = moved.filter((f) => f.y >= 0.78 && f.y < 0.9 && f.x === lane.current);
        const lost = moved.filter((f) => f.y >= 0.9);
        if (caught.length) {
          setScore((s) => s + caught.length);
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        if (lost.length) setLives((l) => l - lost.length);
        const left = moved.filter((f) => !caught.includes(f) && !lost.includes(f));
        if (next.current % 9 === 1) left.push({ id: next.current, x: (next.current * 7) % 3, y: 0 });
        next.current += 1;
        return left;
      });
    }, 60);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (lives > 0) return;
    AsyncStorage.setItem('best', String(score));
    Alert.alert('Game over', `You caught ${score} flies.`, [
      { text: 'Pond', style: 'cancel', onPress: () => router.back() },
      { text: 'Again', onPress: () => { setScore(0); setLives(3); setFlies([]); } }
    ]);
  }, [lives <= 0]);

  const jump = (by: number) => {
    lane.current = Math.max(0, Math.min(2, lane.current + by));
    x.value = withSpring((lane.current - 1) * 110, { damping: 12, stiffness: 160 });
  };
  const swipe = Gesture.Pan().onEnd((e) => {
    'worklet';
    if (Math.abs(e.translationX) > 30) runOnJS(jump)(e.translationX > 0 ? 1 : -1);
  });
  const at = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.bar}>
        <Text style={styles.score} testID="score">Flies {score}</Text>
        <View style={styles.row}>{Array.from({ length: Math.max(0, lives) }, (_, i) => <Feather key={i} name="heart" size={20} color="#ff7b89" />)}</View>
      </View>
      <GestureDetector gesture={swipe}>
        <View style={styles.pond}>
          {flies.map((f) => <View key={f.id} style={[styles.fly, { left: `${20 + f.x * 27}%`, top: `${f.y * 100}%` }]} />)}
          <Animated.View style={[styles.frog, at]} testID="frog"><Frog size={90} /></Animated.View>
        </View>
      </GestureDetector>
      <View style={styles.row}>
        <TouchableOpacity style={styles.key} onPress={() => jump(-1)} accessibilityLabel="Left"><Feather name="arrow-left" size={28} color="#fff" /></TouchableOpacity>
        <TouchableOpacity style={styles.key} onPress={() => jump(1)} accessibilityLabel="Right"><Feather name="arrow-right" size={28} color="#fff" /></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0b3d3a', alignItems: 'center' },
  bar: { width: '100%', maxWidth: 420, flexDirection: 'row', justifyContent: 'space-between', padding: 14 },
  score: { color: '#eafff2', fontSize: 20, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10 },
  pond: { flex: 1, width: '100%', maxWidth: 420, minHeight: Math.min(200, height / 2), backgroundColor: '#12574c', borderRadius: 24, overflow: 'hidden' },
  fly: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#ffd84d' },
  frog: { position: 'absolute', bottom: 8, alignSelf: 'center' },
  key: { width: 88, height: 56, margin: 10, borderRadius: 18, backgroundColor: '#1c9a72', alignItems: 'center', justifyContent: 'center' }
});
