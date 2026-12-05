import { Route, Switch } from "wouter";
import Index from "./pages/index";
import CardPage from "./pages/card";
import AdminPage from "./pages/admin";
import { Provider } from "./components/provider";
import { PrivacyBanner } from "./components/privacy-banner";

function App() {
  return (
    <Provider>
      <div className="site-paper min-h-screen bg-[#F6EADB] text-[#3B2A21] antialiased">
        <div className="relative">
          <Switch>
            <Route path="/" component={Index} />
            <Route path="/r/:slug" component={CardPage} />
            <Route path="/admin" component={AdminPage} />
          </Switch>
        </div>
      </div>
      <PrivacyBanner />
    </Provider>
  );
}

export default App;
