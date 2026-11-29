import { useState, useEffect } from 'react';
import api from './services/api';
import Navbar from './components/Navbar';
import HeroSection from './sections/HeroSection';
import PricelistSection from './sections/PricelistSection';
import QueueSection from './sections/QueueSection';
import AboutSection from './sections/AboutSection';

// Halaman-halaman autentikasi:
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

// Halaman Customer Portal:
import CustomerPortal from './pages/customer/CustomerPortal';
// Halaman Admin Portal:
import AdminPortal from './pages/admin/AdminPortal';
import { getActiveUser, clearActiveUser } from './utils/authStorage';
import {
  getStudioQueueClosed,
  subscribeStudioQueueStatus,
} from './utils/studioStorage';

export default function App() {
  // 'home' | 'login' | 'register' | 'forgot-password' | 'reset-password' | 'customer' | 'admin'
  const [currentPage, setCurrentPage] = useState('home');
  const [isQueueClosed, setIsQueueClosed] = useState(getStudioQueueClosed);

  // Monitor perubahan status penutupan studio secara real-time
  useEffect(() => {
    return subscribeStudioQueueStatus((isClosed) => {
      setIsQueueClosed(isClosed);
    });
  }, []);

  // Interactive mouse light follower across homescreen
  useEffect(() => {
    const handlePointerMove = (e) => {
      document.documentElement.style.setProperty('--cursor-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--cursor-y', `${e.clientY}px`);
    };
    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  useEffect(() => {
    if (currentPage === 'home') {
      document.documentElement.classList.add('homescreen-mode');
      document.documentElement.style.scrollSnapType = 'y mandatory';
    } else {
      document.documentElement.classList.remove('homescreen-mode');
      document.documentElement.style.scrollSnapType = 'none';
      window.scrollTo(0, 0);
    }
    return () => {
      document.documentElement.style.scrollSnapType = 'none';
    };
  }, [currentPage]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Abaikan jika network error atau offline
    }
    clearActiveUser();
    localStorage.removeItem('token');
    setCurrentPage('home');
  };

  // Navigasi Satu Pintu: jika sudah login diarahkan ke portal sesuai rolenya, jika belum diarahkan ke login
  const handlePortalEntry = () => {
    const user = getActiveUser();
    if (user) {
      const role = String(user.role || '').toLowerCase();
      if (role === 'admin' || role === 'superadmin') {
        setCurrentPage('admin');
      } else {
        setCurrentPage('customer');
      }
    } else {
      setCurrentPage('login');
    }
  };

  if (currentPage === 'admin') {
    return (
      <AdminPortal
        onNavigateHome={() => setCurrentPage('home')}
        onNavigateCustomer={() => setCurrentPage('customer')}
        onLogout={handleLogout}
      />
    );
  }

  if (currentPage === 'customer') {
    return (
      <CustomerPortal
        onLogout={handleLogout}
        onNavigateHome={() => setCurrentPage('home')}
        onNavigateAdmin={() => setCurrentPage('admin')}
      />
    );
  }

  if (currentPage === 'login') {
    return <LoginPage onNavigate={setCurrentPage} />;
  }
  if (currentPage === 'register') {
    return <RegisterPage onNavigate={setCurrentPage} />;
  }
  if (currentPage === 'forgot-password') {
    return <ForgotPasswordPage onNavigate={setCurrentPage} />;
  }
  if (currentPage === 'reset-password') {
    return <ResetPasswordPage onNavigate={setCurrentPage} />;
  }

  return (
    <div className="homescreen-metallic-flow relative min-h-screen w-full flex flex-col">
      {/* Dynamic spotlight layer that follows mouse cursor */}
      <div className="cursor-spotlight-overlay" aria-hidden="true" />
      <Navbar onLoginClick={handlePortalEntry} onLogout={handleLogout} />

      {/* Operational Alert Banner: Antrean Ditutup Sementara */}
      {isQueueClosed && (
        <div className="w-full bg-[#1c1316]/95 border-b border-rose-500/40 text-rose-200 shadow-[0_4px_25px_rgba(244,63,94,0.25)] backdrop-blur-md sticky top-16 sm:top-20 z-40 animate-fadeSlide">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div>
              <span className="font-headline font-black uppercase tracking-wider text-rose-300 mr-2 text-xs sm:text-sm">
                PEMBERITAHUAN STUDIO:
              </span>
              <span className="font-body text-slate-200 text-xs sm:text-sm">
                Penerimaan antrean saat ini <strong>ditutup sementara</strong>. Pengambilan nomor antrean baru dan booking dijeda hingga sesi pelayanan dibuka kembali.
              </span>
            </div>
            <span className="shrink-0 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-headline font-black uppercase tracking-wider bg-rose-500/20 border border-rose-400/40 text-rose-200 shadow-sm hidden md:inline-block">
              DITANGGUHKAN
            </span>
          </div>
        </div>
      )}

      <main className="flex-1 w-full">
        <HeroSection />
        <PricelistSection />
        <QueueSection onBookingClick={handlePortalEntry} />
        <AboutSection />
      </main>
    </div>
  );
}
