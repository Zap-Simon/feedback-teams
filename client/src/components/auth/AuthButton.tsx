import { Button } from "@/components/ui/button";
import { Settings, LogOut, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Link } from "wouter";

interface AuthButtonProps {
  onLoginRequired?: () => void;
}

export function AuthButton({ onLoginRequired }: AuthButtonProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleAdminClick = () => {
    if (!isAuthenticated) {
      if (onLoginRequired) {
        onLoginRequired();
      } else {
        toast({
          title: "Authentication Required",
          description: "Please sign in to access admin features.",
          variant: "destructive",
        });
        // Redirect to login
        window.location.href = "/api/login";
      }
      return;
    }
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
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

  if (!isAuthenticated) {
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
        title={`Logout ${(user as any)?.firstName || (user as any)?.email || 'User'}`}
      >
        <LogOut className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}