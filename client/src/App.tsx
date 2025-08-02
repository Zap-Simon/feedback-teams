import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import FeedbackForm from "@/pages/feedback-form";
import AdminDashboard from "@/pages/admin-dashboard";
import Community from "@/pages/community";
import { TrainingDashboard } from "@/pages/training-dashboard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={FeedbackForm} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/community" component={Community} />
      <Route path="/training" component={TrainingDashboard} />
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
