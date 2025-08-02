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
  LazyCommunity,
  LazyTrainingDashboard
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
      <Route path="/community" component={() => (
        <LazyWrapper>
          <LazyCommunity />
        </LazyWrapper>
      )} />
      <Route path="/training" component={() => (
        <LazyWrapper>
          <LazyTrainingDashboard />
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
