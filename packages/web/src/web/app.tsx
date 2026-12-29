import { Route, Switch } from "wouter";
import { Heart } from "lucide-react";
import Index from "./pages/index";
import CardPage from "./pages/card";
import AdminPage from "./pages/admin";
import { Provider } from "./components/provider";
import { PrivacyNotice } from "./components/privacy-banner";

function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center font-sans text-[#6E5A4E]">
      <div className="max-w-md space-y-4">
        <h1 className="font-serif text-3xl text-[#3B2A21]">Esta página no existe</h1>
        <p>Revisa el link o vuelve al inicio para crear tu carta.</p>
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#8E2433] px-6 py-3 text-sm font-medium text-[#FFF6E6] hover:bg-[#A3313F]"
        >
          <Heart className="size-4" /> Ir al inicio
        </a>
      </div>
    </main>
  );
}

function App() {
  return (
    <Provider>
      <div className="site-paper min-h-screen bg-[#F6EADB] text-[#3B2A21] antialiased">
        <div className="relative">
          <Switch>
            <Route path="/" component={Index} />
            <Route path="/r/:slug" component={CardPage} />
            <Route path="/admin" component={AdminPage} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </div>
      <PrivacyNotice />
    </Provider>
  );
}

export default App;
