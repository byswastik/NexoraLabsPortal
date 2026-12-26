import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
export const useGame = defineStore('game', () => { const score = ref(0); const double = computed(() => score.value * 2); function add(n: number) { score.value += n } return { score, double, add } })
