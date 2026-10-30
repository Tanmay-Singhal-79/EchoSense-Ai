import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import LiveDetection from './pages/LiveDetection';
import AudioAnalysis from './pages/AudioAnalysis';
import FaceAnalysis from './pages/FaceAnalysis';
import MultimodalAnalysis from './pages/MultimodalAnalysis';
import EmotionHistory from './pages/EmotionHistory';
import About from './pages/About';
import { getHealth } from './services/api';

export default function App() {
  const [engineOnline, setEngineOnline] = useState(true);

  useEffect(() => {
    let mounted = true;
    const checkHealth = async () => {
      try {
        await getHealth();
        if (mounted) setEngineOnline(true);
      } catch {
        if (mounted) setEngineOnline(false);
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col selection:bg-white selection:text-black">
        <Navbar engineOnline={engineOnline} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live" element={<LiveDetection />} />
            <Route path="/audio" element={<AudioAnalysis />} />
            <Route path="/face" element={<FaceAnalysis />} />
            <Route path="/multimodal" element={<MultimodalAnalysis />} />
            <Route path="/history" element={<EmotionHistory />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
