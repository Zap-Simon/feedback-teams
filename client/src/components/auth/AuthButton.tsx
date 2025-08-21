import { Button } from "@/components/ui/button";
import { Settings, LogOut, User } from "lucide-react";
import { useAzureAuth } from "@/hooks/useAzureAuth";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface AuthButtonProps {
  onLoginRequired?: () => void;
  hideAdminButton?: boolean;
}

export function AuthButton({ onLoginRequired, hideAdminButton }: AuthButtonProps) {
  const { user, isLoading, isAuthenticated, signIn, signOut } = useAzureAuth();
  const { toast } = useToast();

  const handleAdminClick = async () => {
    if (!isAuthenticated) {
      if (onLoginRequired) {
        onLoginRequired();
      } else {
        try {
          await signIn();
          // After successful login, redirect to admin page
          window.location.href = "/admin";
        } catch (error) {
          toast({
            title: "Authentication Failed",
            description: "Please try signing in again.",
            variant: "destructive",
          });
        }
      }
      return;
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: "Signed Out",
        description: "You have been successfully signed out.",
      });
    } catch (error) {
      toast({
        title: "Sign Out Failed",
        description: "There was an error signing out.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-white hover:bg-white/20 focus:bg-white/20 active:bg-white/30 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 px-2"
        disabled
        data-testid="button-auth-loading"
      >
        <Settings className="w-3.5 h-3.5 mr-1 animate-spin" />
        <span className="text-xs">Loading...</span>
      </Button>
    );
  }

  if (!isAuthenticated && !hideAdminButton) {
    return (
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-white hover:bg-white/20 focus:bg-white/20 active:bg-white/30 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 px-2"
        onClick={handleAdminClick}
        data-testid="button-login"
      >
        <Settings className="w-3.5 h-3.5 mr-1" />
        <span className="text-xs">Admin</span>
      </Button>
    );
  }

  if (!isAuthenticated && hideAdminButton) {
    return null; // Don't show admin button in Teams mode
  }

  if (hideAdminButton) {
    return (
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-white hover:bg-white/20 focus:bg-white/20 active:bg-white/30 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 px-1"
        onClick={handleLogout}
        data-testid="button-logout"
        title={`Logout ${user?.name || user?.username || 'User'}`}
      >
        <LogOut className="w-3.5 h-3.5" />
      </Button>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-white hover:bg-white/20 focus:bg-white/20 active:bg-white/30 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 px-2" 
        asChild
        data-testid="button-admin-dashboard"
      >
        <Link href="/admin">
          <Settings className="w-3.5 h-3.5 mr-1" />
          <span className="text-xs">Admin</span>
        </Link>
      </Button>
      
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-white hover:bg-white/20 focus:bg-white/20 active:bg-white/30 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 px-1"
        onClick={handleLogout}
        data-testid="button-logout"
        title={`Logout ${user?.name || user?.username || 'User'}`}
      >
        <LogOut className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}