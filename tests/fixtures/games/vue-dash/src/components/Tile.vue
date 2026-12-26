<script lang="ts">
import { defineComponent, PropType } from 'vue'
export default defineComponent({ props: { spot: { type: Object as PropType<{ x: number; on?: boolean }>, required: true } }, emits: ['hit'], data() { return { n: 0 } }, methods: { tap(): void { this.n++; this.$emit('hit') } } })
</script>
<template><button :class="{ on: spot.on }" @click="tap">{{ spot.x }}/{{ n }}</button></template>
<style scoped>.on { color: gold }</style>
