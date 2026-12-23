<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useInterval } from '@vueuse/core'
import { useGame } from '@/stores/game'
import Tile from '@/components/Tile.vue'
interface Spot { x: number; on?: boolean }
const spots = ref<Spot[]>([{ x: 1 }, { x: 2, on: true }])
const game = useGame()
const t = useInterval(200)
onMounted(() => { game.add(3) })
</script>
<template>
  <main class="home"><h1>Vue Dash</h1><Tile v-for="s in spots" :key="s.x" :spot="s" @hit="game.add(s.x)" /><p id="s">{{ game.score }} {{ game.double }} {{ t > 1 ? 'ticks' : '' }}</p><RouterLink to="/about">About</RouterLink></main>
</template>
<style scoped lang="scss">
.home { h1 { color: tomato; } }
</style>
