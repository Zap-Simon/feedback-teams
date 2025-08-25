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
        
        return (
          <LazyWrapper>
            {isTeamsUrl ? (
              <LazyAdminDashboard />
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
          <LazyAdminDashboard />
        </LazyWrapper>
      )} />
      <Route path="/teams" component={() => (
        <LazyWrapper>
          <LazyAdminDashboard />
        </LazyWrapper>
      )} />
      <Route path="/teams/config" component={() => (
        <LazyWrapper>
          <div className="p-8 text-center">
            <h1 className="text-2xl font-bold mb-4">Configure Feedback Hub</h1>
            <p className="mb-6">Setting up your feedback dashboard...</p>
            <script dangerouslySetInnerHTML={{__html: `
              (function() {
                if (typeof microsoftTeams !== 'undefined') {
                  microsoftTeams.initialize();
                  microsoftTeams.settings.setValidityState(true);
                  microsoftTeams.settings.registerOnSaveHandler(function(saveEvent) {
                    microsoftTeams.settings.setSettings({
                      entityId: "feedback-hub-dashboard",
                      contentUrl: "https://feedback.glaziermate.tech/?teams=true",
                      suggestedDisplayName: "Feedback Hub"
                    });
                    saveEvent.notifySuccess();
                  });
                }
              })();
            `}} />
          </div>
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
