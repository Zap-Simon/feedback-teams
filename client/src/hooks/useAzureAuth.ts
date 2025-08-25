import { useState, useEffect } from "react";
import { authService } from "@/auth/authService";

export function useAzureAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await authService.initialize();
        const authStatus = authService.isAuthenticated();
        setIsAuthenticated(authStatus);
        
        if (authStatus) {
          setUser(authService.getCurrentUser());
        }
      } catch (error) {
        console.error('Authentication initialization failed:', error);
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Periodically check auth status
  useEffect(() => {
    const checkAuthStatus = () => {
      const currentAuthState = authService.isAuthenticated();
      if (currentAuthState !== isAuthenticated) {
        setIsAuthenticated(currentAuthState);
        if (currentAuthState) {
          setUser(authService.getCurrentUser());
        } else {
          setUser(null);
        }
      }
    };

    const authCheckInterval = setInterval(checkAuthStatus, 5000); // Check every 5 seconds
    
    return () => {
      clearInterval(authCheckInterval);
    };
  }, [isAuthenticated]);

  const signIn = async () => {
    try {
      await authService.signIn();
      setIsAuthenticated(authService.isAuthenticated());
      if (authService.isAuthenticated()) {
        setUser(authService.getCurrentUser());
        // Check if we're in Teams mode - if so, stay on current page, otherwise redirect to admin
        const isTeamsMode = window.location.search.includes('teams=true');
        if (!isTeamsMode) {
          window.location.href = "/admin";
        }
        // Teams users stay on their current page (feedback form or submissions as intended)
      }
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await authService.signOut();
      setIsAuthenticated(false);
      setUser(null);
    } catch (error) {
      console.error('Sign out failed:', error);
      throw error;
    }
  };

  const getAccessToken = async () => {
    try {
      return await authService.getAccessToken();
    } catch (error) {
      console.error('Failed to get access token:', error);
      throw error;
    }
  };

  return {
    isAuthenticated,
    isLoading,
    user,
    signIn,
    signOut,
    getAccessToken,
  };
}