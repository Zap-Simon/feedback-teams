import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { authService } from "@/auth/authService";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const headers: Record<string, string> = data ? { "Content-Type": "application/json" } : {};
  
  // Check if we're in Teams mode - prioritize /teams path
  const isTeamsMode = typeof window !== 'undefined' && 
    (window.location.pathname === '/teams' || window.location.search.includes('teams=true'));
  
  // Add Teams context parameter if in Teams mode
  let finalUrl = url;
  if (isTeamsMode && !url.includes('teams=true')) {
    const separator = url.includes('?') ? '&' : '?';
    finalUrl = `${url}${separator}teams=true`;
  }
  
  // Add authorization header if user is authenticated (skip in Teams mode)
  try {
    if (!isTeamsMode && authService.isAuthenticated()) {
      const token = await authService.getAccessToken();
      headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error("Failed to get access token:", error);
    // Continue without token for public endpoints or Teams mode
  }

  const res = await fetch(finalUrl, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const headers: Record<string, string> = {};
    
    // Check if we're in Teams mode - prioritize /teams path
    const isTeamsMode = typeof window !== 'undefined' && 
      (window.location.pathname === '/teams' || window.location.search.includes('teams=true'));
    
    // Build URL with Teams context if needed
    let url = queryKey.join("/") as string;
    if (isTeamsMode && !url.includes('teams=true')) {
      const separator = url.includes('?') ? '&' : '?';
      url = `${url}${separator}teams=true`;
    }
    
    // Add authorization header if user is authenticated (skip in Teams mode)
    try {
      if (!isTeamsMode && authService.isAuthenticated()) {
        const token = await authService.getAccessToken();
        headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error("Failed to get access token:", error);
      // Continue without token for public endpoints or Teams mode
    }

    const res = await fetch(url, {
      headers,
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: true, // Enable refetch on focus for Teams refresh
      staleTime: 5 * 60 * 1000, // 5 minutes - make data stale after 5 minutes
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
