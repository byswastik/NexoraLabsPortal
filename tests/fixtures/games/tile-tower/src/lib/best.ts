export const bestScore = () => Number(localStorage.getItem("tower-best") ?? 0);
export const keepBest = (n: number) => { if (n > bestScore()) localStorage.setItem("tower-best", String(n)); };
