import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import LiveDetection from './pages/LiveDetection';
import AudioAnalysis from './pages/AudioAnalysis';
import FaceAnalysis from './pages/FaceAnalysis';
import MultimodalAnalysis from './pages/MultimodalAnalysis';
import EmotionHistory from './pages/EmotionHistory';
import About from './pages/About';
import AuthPage from './pages/AuthPage';
import LoadingSpinner from './components/LoadingSpinner';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/useAuth';
import { getHealth } from './services/api';

function ProtectedLayout({ engineOnline }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner text="Checking your account..." />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col selection:bg-white selection:text-black">
      <Navbar engineOnline={engineOnline} />
      <main className="flex-1 max-w-7xl w-full min-w-0 mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const [health, setHealth] = useState({ userId: null, online: false });
  const userId = user?.uid;

  useEffect(() => {
    if (!userId) return undefined;

    let mounted = true;
    const checkHealth = async () => {
      try {
        await getHealth();
        if (mounted) setHealth({ userId, online: true });
      } catch {
        if (mounted) setHealth({ userId, online: false });
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [userId]);

  const engineOnline = health.userId === userId && health.online;

  return (
    <Routes>
      <Route
        path="/login"
        element={loading ? <LoadingSpinner text="Checking your account..." /> : user ? <Navigate to="/" replace /> : <AuthPage mode="login" />}
      />
      <Route
        path="/signup"
        element={loading ? <LoadingSpinner text="Checking your account..." /> : user ? <Navigate to="/" replace /> : <AuthPage mode="signup" />}
      />
      <Route element={<ProtectedLayout engineOnline={engineOnline} />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/live" element={<LiveDetection />} />
        <Route path="/audio" element={<AudioAnalysis />} />
        <Route path="/face" element={<FaceAnalysis />} />
        <Route path="/multimodal" element={<MultimodalAnalysis />} />
        <Route path="/history" element={<EmotionHistory />} />
        <Route path="/about" element={<About />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
