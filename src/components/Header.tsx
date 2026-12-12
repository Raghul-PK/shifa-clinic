import { firebaseAuth } from '../services/firebase';
import { CalendarDays, LogOut, Stethoscope, Users } from 'lucide-react';
import type { User } from '../types/clinic';
import { ShifaLogo } from './ShifaLogo';

export type MainPage = 'appointments' | 'patients' | 'doctors';

interface HeaderProps {
  user: User;
  activePage: MainPage;
  onSelectPage: (page: MainPage) => void;
  onLogout: () => void;
}

export function Header({
  user,
  activePage,
  onSelectPage,
  onLogout,
}: HeaderProps) {
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="topbar no-print">
      <div className="topbar-inner">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onSelectPage('appointments')}
            title="Go to Today's Appointments"
          >
            <span className="brand-emblem brand-emblem-light">
              <ShifaLogo height={32} />
            </span>
            <span className="brand-text">
              <strong>SHIFA CLINIC</strong>
              <small>{todayLabel}</small>
            </span>
          </button>

          <nav className="topbar-nav" aria-label="Main navigation">
            <button
              type="button"
              className={`nav-pill ${activePage === 'appointments' ? 'active' : ''}`}
              onClick={() => onSelectPage('appointments')}
            >
              <CalendarDays size={15} />
              <span>Appointments</span>
            </button>
            <button
              type="button"
              className={`nav-pill ${activePage === 'patients' ? 'active' : ''}`}
              onClick={() => onSelectPage('patients')}
            >
              <Users size={15} />
              <span>Patients</span>
            </button>
            {(firebaseAuth ? user.admin : user.role === 'frontdesk') && (
              <button
                type="button"
                className={`nav-pill ${activePage === 'doctors' ? 'active' : ''}`}
                onClick={() => onSelectPage('doctors')}
              >
                <Stethoscope size={15} />
                <span>{firebaseAuth ? 'Staff' : 'Doctors'}</span>
              </button>
            )}
          </nav>
        </div>

        <div className="topbar-right">
          <div className="user-pill">
            <span className="user-avatar">
              {user.displayName.replace(/^Dr\.\s*/i, '').charAt(0).toUpperCase()}
            </span>
            <div className="user-meta">
              <span className="user-name">{user.displayName}</span>
              <span className="user-role">
                {user.role === 'doctor'
                  ? 'Doctor'
                  : user.role === 'frontdesk'
                    ? user.admin || !firebaseAuth ? 'Front Desk / Admin' : 'Front Desk'
                    : 'Nurse / Staff'}
              </span>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
