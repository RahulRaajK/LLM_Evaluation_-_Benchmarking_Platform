import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import PromptTester from './pages/PromptTester';
import BenchmarkRunner from './pages/BenchmarkRunner';
import HallucinationDetector from './pages/HallucinationDetector';
import Datasets from './pages/Datasets';
import Results from './pages/Results';
import Leaderboard from './pages/Leaderboard';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <Router>
      <div className="flex h-screen overflow-hidden">
        <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
        <main className={`flex-1 overflow-y-auto transition-all duration-300 ${sidebarOpen ? 'ml-72' : 'ml-20'}`}>
          <div className="p-8 max-w-[1600px] mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/prompt-tester" element={<PromptTester />} />
              <Route path="/benchmark" element={<BenchmarkRunner />} />
              <Route path="/hallucination" element={<HallucinationDetector />} />
              <Route path="/datasets" element={<Datasets />} />
              <Route path="/results" element={<Results />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}

export default App;
