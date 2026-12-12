import { useState } from 'react';
import { Header, type MainPage } from './components/Header';
import { DashboardPage } from './pages/DashboardPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { LoginPage } from './pages/LoginPage';
import { PatientVisitPage } from './pages/PatientVisitPage';
import { PatientsPage } from './pages/PatientsPage';
import { getCurrentUser, logout } from './services/authService';
import type { User } from './types/clinic';

export function App() {
  const [user, setUser] = useState<User | null>(() => getCurrentUser());
  const [activePage, setActivePage] = useState<MainPage>('appointments');
  const [activeVisitId, setActiveVisitId] = useState<string | null>(null);
  const [appointmentDate, setAppointmentDate] = useState('');

  async function handleLogout() {
    await logout();
    setActiveVisitId(null);
    setActivePage('appointments');
    setAppointmentDate('');
    setUser(null);
  }

  function handleSelectPage(page: MainPage) {
    setActiveVisitId(null);
    setActivePage(page);
  }

  if (!user) {
    return <LoginPage onLoginSuccess={setUser} />;
  }

  return (
    <div className="app-shell">
      <Header
        user={user}
        activePage={activePage}
        onSelectPage={handleSelectPage}
        onLogout={() => void handleLogout()}
      />

      {activeVisitId ? (
        <PatientVisitPage
          visitId={activeVisitId}
          currentUser={user}
          onBack={() => setActiveVisitId(null)}
        />
      ) : activePage === 'doctors' && user.role === 'frontdesk' ? (
        <DoctorsPage />
      ) : activePage === 'patients' ? (
        <PatientsPage
          currentUser={user}
          onOpenVisit={(visitId) => setActiveVisitId(visitId)}
          onGoToAppointments={() => setActivePage('appointments')}
        />
      ) : (
        <DashboardPage
          currentUser={user}
          appointmentDate={appointmentDate}
          onAppointmentDateChange={setAppointmentDate}
          onOpenVisit={(visitId) => setActiveVisitId(visitId)}
        />
      )}
    </div>
  );
}

export default App;
