import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { TimerBar } from './components/layout/TimerBar';

// Placeholder pages - will be implemented in later tasks
function DashboardPlaceholder() {
  return <div className="p-6 text-center text-gray-500">Dashboard (coming soon)</div>;
}
function TimelinePlaceholder() {
  return <div className="p-6 text-center text-gray-500">Timeline (coming soon)</div>;
}
function ReportsPlaceholder() {
  return <div className="p-6 text-center text-gray-500">Reports (coming soon)</div>;
}
function SettingsPlaceholder() {
  return <div className="p-6 text-center text-gray-500">Settings (coming soon)</div>;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <TimerBar />
        <main>
          <Routes>
            <Route path="/" element={<DashboardPlaceholder />} />
            <Route path="/timeline" element={<TimelinePlaceholder />} />
            <Route path="/reports" element={<ReportsPlaceholder />} />
            <Route path="/settings" element={<SettingsPlaceholder />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
