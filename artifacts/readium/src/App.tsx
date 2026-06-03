import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import NotFound from "@/pages/not-found";
import Home from "./pages/Home";
import Chat from "./pages/Chat";
import Dms from "./pages/Dms";
import DmThread from "./pages/DmThread";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import { UserProvider, useUser, hasRole } from "./lib/UserContext";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useUser();
  if (isLoading) return <div className="min-h-screen bg-white text-black font-mono flex items-center justify-center">Loading...</div>;
  if (!user || !user.username) return <Redirect to="/auth" />;
  return <Component />;
}

function AdminRoute() {
  const { user, isLoading } = useUser();
  if (isLoading) return <div className="min-h-screen bg-white text-black font-mono flex items-center justify-center">Loading...</div>;
  if (!user || !user.username) return <Redirect to="/auth" />;
  if (!hasRole(user, "admin")) return <Redirect to="/" />;
  return <Admin />;
}

function AuthRoute() {
  const { user, isLoading } = useUser();
  if (isLoading) return <div className="min-h-screen bg-white text-black font-mono flex items-center justify-center">Loading...</div>;
  if (user && user.username) return <Redirect to="/" />;
  return <Auth />;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthRoute} />
      <Route path="/" component={() => <ProtectedRoute component={Home} />} />
      <Route path="/chat" component={() => <ProtectedRoute component={Chat} />} />
      <Route path="/dms" component={() => <ProtectedRoute component={Dms} />} />
      <Route path="/dms/:id" component={() => <ProtectedRoute component={DmThread} />} />
      <Route path="/settings" component={() => <ProtectedRoute component={Settings} />} />
      <Route path="/admin" component={AdminRoute} />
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
