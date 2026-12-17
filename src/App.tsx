import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { Web3Provider } from "@/components/Web3Provider";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import SponsorsPage from "./pages/SponsorsPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import NewSponsorPage from "./pages/NewSponsorPage";
import EditSponsorPage from "./pages/EditSponsorPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminAccountingPage from "./pages/AdminAccountingPage";
import PlatformAccountingPage from "./pages/PlatformAccountingPage";
import TransactionHistoryPage from "./pages/TransactionHistoryPage";

const queryClient = new QueryClient();

const App = () => (
  <WagmiWrapper>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/sponsors" element={<SponsorsPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/dashboard/new" element={<NewSponsorPage />} />
              <Route path="/dashboard/edit/:id" element={<EditSponsorPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/accounting" element={<AdminAccountingPage />} />
              <Route path="/admin/platform-accounting" element={<PlatformAccountingPage />} />
              <Route path="/admin/transactions" element={<TransactionHistoryPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </WagmiWrapper>
);

// Separate wrapper to handle Web3Provider which needs wagmi
const WagmiWrapper = ({ children }: { children: React.ReactNode }) => (
  <Web3Provider>{children}</Web3Provider>
);

export default App;
