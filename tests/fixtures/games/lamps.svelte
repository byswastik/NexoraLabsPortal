<script>
  // Lights out on three by three, the way an AI tool writes Svelte 5
  import { scale } from 'svelte/transition';
  let lamps = $state(Array.from({ length: 9 }, (_, i) => [1, 3, 4, 5, 7].includes(i)));
  let moves = $state(0);
  let left = $derived(lamps.filter(Boolean).length);

  function press(i) {
    moves += 1;
    for (const j of [i, i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1]) if (j >= 0 && j < 9) lamps[j] = !lamps[j];
  }
</script>

<main>
  <h1>Lamps Out</h1>
  <div class="board">
    {#each lamps as lit, i}
      <button class:lit aria-label={`Lamp ${i + 1}`} onclick={() => press(i)}></button>
    {/each}
  </div>
  {#if left === 0}<p id="won" in:scale>Dark in {moves}</p>{:else}<p>{left} lit</p>{/if}
</main>

<style>
  main { display: grid; gap: 18px; justify-items: center; color: #f4ecd8; font-family: Georgia, serif; }
  .board { display: grid; grid-template-columns: repeat(3, 84px); gap: 10px; }
  button { height: 84px; border: 0; border-radius: 50%; background: #2b2f45; transition: background 0.2s, box-shadow 0.2s; }
  .lit { background: #ffd36b; box-shadow: 0 0 34px #ffb93b; }
</style>
