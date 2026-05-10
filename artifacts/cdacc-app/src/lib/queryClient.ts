import { QueryClient } from "@tanstack/react-query";
import { setBaseUrl, setAuthTokenGetter } from "@workspace/api-client-react";

setBaseUrl(null);

export function setupAuthTokenGetter(getToken: () => Promise<string | null>) {
  setAuthTokenGetter(async () => {
    const token = await getToken();
    return token ?? null;
  });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
});
