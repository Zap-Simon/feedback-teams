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
import { TeamsGuard } from "@/components/TeamsGuard";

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
          <TeamsGuard allowBrowserAccess={false}>
            <LazyAdminDashboard />
          </TeamsGuard>
        </LazyWrapper>
      )} />
      <Route path="/teams" component={() => {
        // Check if we're in Teams app context and mobile
        const isInTeamsApp = window.self !== window.top;
        const isMobile = /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent);
        
        // Only redirect mobile Teams app to /submissions?teams=true
        // Desktop Teams and browsers stay on /teams with warning
        if (isInTeamsApp && isMobile) {
          window.location.href = '/submissions?teams=true';
          return null;
        }
        
        // For desktop Teams and browser users, show normal Teams route (with security warning)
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
