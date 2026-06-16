import { useState } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import LoadingIntro from "@/components/LoadingIntro";

const queryClient = new QueryClient();

const INTRO_KEY = "cocox-intro-seen";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/:slug" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(INTRO_KEY) !== "1";
    } catch {
      return true;
    }
  });

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
        {showIntro && (
          <LoadingIntro
            onComplete={() => {
              try {
                sessionStorage.setItem(INTRO_KEY, "1");
              } catch {
                /* private mode may throw; ignore */
              }
              setShowIntro(false);
            }}
          />
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
