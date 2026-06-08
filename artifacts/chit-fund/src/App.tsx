import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Groups from "@/pages/groups/index";
import NewGroup from "@/pages/groups/new";
import GroupDetail from "@/pages/groups/[id]/index";
import GroupContributions from "@/pages/groups/[id]/contributions";
import GroupAuctions from "@/pages/groups/[id]/auctions";
import ArchivedGroups from "@/pages/groups/archived";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/groups/archived" component={ArchivedGroups} />
      <Route path="/groups/new" component={NewGroup} />
      <Route path="/groups/:id" component={GroupDetail} />
      <Route path="/groups/:id/contributions" component={GroupContributions} />
      <Route path="/groups/:id/auctions" component={GroupAuctions} />
      <Route path="/groups" component={Groups} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
