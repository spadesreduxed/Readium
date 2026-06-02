import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import NotFound from "@/pages/not-found";
import Home from "./pages/Home";
import Chat from "./pages/Chat";
import Dms from "./pages/Dms";
import DmThread from "./pages/DmThread";
import Settings from "./pages/Settings";
import { UserProvider } from "./lib/UserContext";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/chat" component={Chat} />
      <Route path="/dms" component={Dms} />
      <Route path="/dms/:id" component={DmThread} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
      </UserProvider>
    </QueryClientProvider>
  );
}

export default App;
