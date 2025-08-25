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
      <Route path="/" component={() => {
        const urlParams = new URLSearchParams(window.location.search);
        const isTeamsUrl = urlParams.get('teams') === 'true';
        const showSubmissions = urlParams.get('view') === 'submissions';
        
        // Debug logging for Teams routing (remove this later)
        if (isTeamsUrl) {
          console.log('TEAMS ROUTE DEBUG:', {
            url: window.location.href,
            search: window.location.search,
            isTeamsUrl,
            showSubmissions,
            shouldShowForm: isTeamsUrl && !showSubmissions
          });
        }
        
        return (
          <LazyWrapper>
            {isTeamsUrl ? (
              <TeamsGuard allowBrowserAccess={false}>
                {showSubmissions ? <LazyAdminDashboard /> : <LazyFeedbackForm />}
              </TeamsGuard>
            ) : (
              <LazyFeedbackForm />
            )}
          </LazyWrapper>
        );
      }} />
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
      <Route path="/teams" component={() => (
        <LazyWrapper>
          <TeamsGuard allowBrowserAccess={false}>
            <LazyAdminDashboard />
          </TeamsGuard>
        </LazyWrapper>
      )} />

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
