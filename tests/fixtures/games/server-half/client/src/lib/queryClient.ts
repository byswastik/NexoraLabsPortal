import { QueryClient, QueryFunction } from "@tanstack/react-query";
export async function apiRequest(method: string, url: string, data?: unknown) { const res = await fetch(url, { method, body: JSON.stringify(data) }); if (!res.ok) throw new Error("bad"); return res; }
export const queryClient = new QueryClient({ defaultOptions: { queries: { queryFn: async ({ queryKey }) => (await fetch(queryKey[0] as string)).json(), retry: false } } });
