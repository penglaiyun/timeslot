import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { TimerBar } from './components/layout/TimerBar';
import { Dashboard } from './components/dashboard/Dashboard';
import { Timeline } from './components/timeline/Timeline';
import { Reports } from './components/reports/Reports';
import { Settings } from './components/settings/Settings';
import { ReminderToast } from './components/shared/ReminderToast';
import { useScheduleReminder } from './hooks/useScheduleReminder';

export default function App() {
  const { reminder, dismiss } = useScheduleReminder();

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <TimerBar />
        <main>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {reminder && <ReminderToast reminder={reminder} onDismiss={dismiss} />}
      </div>
    </BrowserRouter>
  );
}
