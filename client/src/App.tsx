import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { 
  LazyWrapper,
  LazyFeedbackForm,
  LazyAdminDashboard,
  LazyTrainingDashboard,
  LazyIOSSelectTest
} from "@/components/LazyComponents";

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => (
        <LazyWrapper>
          <LazyFeedbackForm />
        </LazyWrapper>
      )} />
      <Route path="/admin" component={() => (
        <LazyWrapper>
          <LazyAdminDashboard />
        </LazyWrapper>
      )} />
      <Route path="/submissions" component={() => (
        <LazyWrapper>
          <LazyAdminDashboard />
        </LazyWrapper>
      )} />
      <Route path="/teams" component={() => {
        // Development environment detection
        const isDevelopment = process.env.NODE_ENV === 'development' || 
                             window.location.hostname === 'localhost' ||
                             window.location.hostname.includes('replit');
        
        // Check if we're likely in Teams app context (iframe + development)
        const isLikelyTeamsApp = isDevelopment && window.self !== window.top;
        
        // Redirect Teams app in development to /?teams=true
        if (isLikelyTeamsApp) {
          window.location.href = '/?teams=true';
          return null;
        }
        
        // For browser users, show normal Teams route (with security warning)
        return (
          <LazyWrapper>
            <LazyAdminDashboard />
          </LazyWrapper>
        );
      }} />

      <Route path="/training" component={() => (
        <LazyWrapper>
          <LazyTrainingDashboard />
        </LazyWrapper>
      )} />
      <Route path="/ios-test" component={() => (
        <LazyWrapper>
          <LazyIOSSelectTest />
        </LazyWrapper>
      )} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
