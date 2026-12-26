import { useState } from "react";

export function useToast() {
  const [toasts] = useState<{ id: string; title: string }[]>([]);
  return { toasts };
}
