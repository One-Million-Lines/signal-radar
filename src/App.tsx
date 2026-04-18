import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";
import NewProject from "./pages/NewProject";
import ProjectDetail from "./pages/ProjectDetail";
import OpportunityFeed from "./pages/OpportunityFeed";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import PreviewDashboard from "./pages/preview/PreviewDashboard";
import PreviewProjectDetail from "./pages/preview/PreviewProjectDetail";
import PreviewOpportunityFeed from "./pages/preview/PreviewOpportunityFeed";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Login />;
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/project/new" element={<NewProject />} />
      <Route path="/project/:id" element={<ProjectDetail />} />
      <Route path="/project/:id/feed" element={<OpportunityFeed />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <BrowserRouter>
            <div className="flex min-h-screen flex-col bg-background">
              <Routes>
                <Route path="/preview" element={<PreviewDashboard />} />
                <Route path="/preview/project/:id" element={<PreviewProjectDetail />} />
                <Route path="/preview/project/:id/feed" element={<PreviewOpportunityFeed />} />
                <Route path="/*" element={<ProtectedRoutes />} />
              </Routes>
            </div>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
