import { useEffect, useState } from 'react';
import { Header, type MainPage } from './components/Header';
import { DashboardPage } from './pages/DashboardPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { LoginPage } from './pages/LoginPage';
import { PatientVisitPage } from './pages/PatientVisitPage';
import { StaffPage } from './pages/StaffPage';
import { firebaseAuth, localDemo } from './services/firebase';
import { observeStaff } from './services/staffService';
import { PatientsPage } from './pages/PatientsPage';
import { getCurrentUser, logout } from './services/authService';
import type { User } from './types/clinic';

export function App() {
  const [user, setUser] = useState<User | null>(() => localDemo ? getCurrentUser() : null);
  const [activePage, setActivePage] = useState<MainPage>('appointments');
  const [activeVisitId, setActiveVisitId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseAuth);
  const [authError, setAuthError] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');

  useEffect(() => observeStaff((member, error) => {
    setUser(member);
    setAuthError(error ?? '');
    setAuthReady(true);
    if (!member) {
      setActiveVisitId(null);
      setActivePage('appointments');
      setAppointmentDate('');
    }
  }), []);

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

  if (!authReady) {
    return <main className="login-shell">Checking staff access…</main>;
  }

  if (!user) {
    return <LoginPage onLoginSuccess={setUser} authError={authError} />;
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
      ) : activePage === 'doctors' && (firebaseAuth ? user.admin : user.role === 'frontdesk') ? (
        firebaseAuth ? <StaffPage /> : <DoctorsPage />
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
