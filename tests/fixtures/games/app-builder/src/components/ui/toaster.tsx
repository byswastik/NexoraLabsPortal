import * as ToastPrimitives from "@radix-ui/react-toast";
import { useToast } from "@/hooks/use-toast";

export function Toaster() {
  const { toasts } = useToast();
  return (
    <ToastPrimitives.Provider>
      {toasts.map((t) => (
        <ToastPrimitives.Root key={t.id} className="rounded-lg bg-white p-4 text-black">
          <ToastPrimitives.Title>{t.title}</ToastPrimitives.Title>
        </ToastPrimitives.Root>
      ))}
      <ToastPrimitives.Viewport className="fixed bottom-0 right-0 z-[100] flex p-4" />
    </ToastPrimitives.Provider>
  );
}
