import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import { Frog } from '@/components/Frog';

export default function Home() {
  const router = useRouter();
  const [best, setBest] = useState(0);
  const lift = useSharedValue(0);

  useFocusEffect(useCallback(() => { AsyncStorage.getItem('best').then((v) => setBest(Number(v || 0))); }, []));
  useEffect(() => {
    lift.value = withRepeat(withSequence(withTiming(-14, { duration: 420 }), withTiming(0, { duration: 420 })), -1);
  }, []);
  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));

  return (
    <LinearGradient colors={['#0b3d3a', '#0f6b57', '#1c9a72']} style={styles.fill}>
      <Animated.View entering={FadeInDown.duration(500)}>
        <Text style={styles.title}>Pocket Frog</Text>
      </Animated.View>
      <Animated.View style={hop}><Frog size={140} /></Animated.View>
      <Text style={styles.best} testID="best">Best {best}</Text>
      <Pressable style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]} onPress={() => router.push({ pathname: '/play', params: { lives: 3 } })}>
        <Ionicons name="play" size={24} color="#0b3d3a" />
        <Text style={styles.buttonText}>Play</Text>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  title: { fontSize: 44, fontFamily: 'Fredoka_700Bold', color: '#eafff2' },
  best: { fontSize: 18, color: '#c9f5dc' },
  button: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ffd84d', paddingVertical: 14, paddingHorizontal: 34, borderRadius: 30 },
  buttonText: { fontSize: 22, fontWeight: '700', color: '#0b3d3a' }
});
