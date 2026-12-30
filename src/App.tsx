import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Loans from "./pages/Loans";
import Events from "./pages/Events";
import Groups from "./pages/Groups";
import Subscriptions from "./pages/Subscriptions";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "@/contexts/AuthContext";
import AuthGuard from "@/components/AuthGuard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<AuthGuard><Index /></AuthGuard>} />
            <Route path="/index" element={<AuthGuard><Index /></AuthGuard>} />
            <Route path="/loans" element={<AuthGuard><Loans /></AuthGuard>} />
            <Route path="/events" element={<AuthGuard><Events /></AuthGuard>} />
            <Route path="/groups" element={<AuthGuard><Groups /></AuthGuard>} />
            <Route path="/subscriptions" element={<AuthGuard><Subscriptions /></AuthGuard>} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
