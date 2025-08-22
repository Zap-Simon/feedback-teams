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
      <Route path="/submissions" component={() => {
        // This route is ONLY for Teams app - require ?teams=true parameter
        const urlParams = new URLSearchParams(window.location.search);
        const isTeamsMode = urlParams.get('teams') === 'true';
        
        if (!isTeamsMode) {
          // Redirect regular browsers to /admin instead
          window.location.href = '/admin';
          return null;
        }
        
        return (
          <LazyWrapper>
            <LazyAdminDashboard />
          </LazyWrapper>
        );
      }} />
      <Route path="/teams" component={() => {
        // Check if we're in Teams app context (iframe detection)
        const isInTeamsApp = window.self !== window.top;
        
        // Redirect Teams app (both dev and production) to /submissions?teams=true for proper data access
        if (isInTeamsApp) {
          window.location.href = '/submissions?teams=true';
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
