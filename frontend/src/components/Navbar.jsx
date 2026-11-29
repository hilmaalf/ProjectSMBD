import { useState, useEffect } from 'react';
import { getActiveUser } from '../utils/authStorage';

const links = [
    { href: '#pricelist', label: 'Pricelist' },
    { href: '#antrean', label: 'Lihat Antrean' },
    { href: '#info', label: 'Info Studio' },
];

export default function Navbar({ onLoginClick, onLogout }) {
    const activeUser = getActiveUser();
    const displayName = activeUser?.fullName || activeUser?.full_name || (activeUser?.email ? activeUser.email.split('@')[0] : '');
    const shortName = displayName ? displayName.split(' ')[0] : 'Masuk / Daftar';
    const role = String(activeUser?.role || '').toLowerCase();
    const isAdmin = role === 'admin' || role === 'superadmin';

    const [activeSection, setActiveSection] = useState(() => window.location.hash || '');

    useEffect(() => {
        const handleHashChange = () => {
            setActiveSection(window.location.hash);
        };
        window.addEventListener('hashchange', handleHashChange);

        // Pantau posisi scroll section aktif di homescreen
        const sectionIds = ['beranda', 'pricelist', 'antrean', 'info'];
        const elements = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const hash = `#${entry.target.id}`;
                        setActiveSection(hash);
                    }
                });
            },
            {
                root: null,
                threshold: 0.35,
            }
        );

        elements.forEach((el) => observer.observe(el));

        return () => {
            window.removeEventListener('hashchange', handleHashChange);
            observer.disconnect();
        };
    }, []);

    return (
        <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#18212c]/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 sm:h-20 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Logo Brand */}
                <a
                    href="#beranda"
                    onClick={() => setActiveSection('#beranda')}
                    title="Studio Cukur Boyolali"
                    className="group flex items-center cursor-pointer"
                >
                    <div className="rounded-sm border-[2px] sm:border-[2.5px] border-white px-2 sm:px-2.5 py-0.5 sm:py-1 text-center tracking-tighter text-white transition-colors duration-200 group-hover:bg-white group-hover:text-neutral-900">
                        <div className="font-display text-[12px] sm:text-[14px] font-black leading-none group-hover:text-neutral-900 transition-colors">
                            STUDIO
                        </div>
                        <div className="font-display text-[12px] sm:text-[14px] font-black leading-none group-hover:text-neutral-900 transition-colors">
                            CUKUR
                        </div>
                    </div>
                </a>

                {/* Navigasi Utama dengan Garis Bawah Aktif (Active Tab Underline) */}
                <nav className="hidden h-full items-center gap-7 text-xs font-bold uppercase tracking-wider text-slate-300 md:flex">
                    {links.map((l) => {
                        const isActive = activeSection === l.href;
                        return (
                            <a
                                key={l.href}
                                href={l.href}
                                onClick={() => setActiveSection(l.href)}
                                className={`relative flex h-full items-center px-1 transition-colors duration-200 cursor-pointer ${
                                    isActive
                                        ? 'text-white font-extrabold'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                <span className="py-1 transition-transform duration-150 active:scale-95">
                                    {l.label}
                                </span>
                                {isActive && (
                                    <span className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#8bb5f0] via-[#c5ddfe] to-[#8bb5f0] shadow-[0_0_10px_rgba(167,201,248,0.75)] animate-fadeSlide" />
                                )}
                            </a>
                        );
                    })}
                </nav>

                {/* Akses Satu Pintu (Hanya Tombol Masuk / Daftar) */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onLoginClick}
                        className="metallic-glass inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full px-3.5 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 hover:border-white/30 hover:shadow-[0_0_15px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                        title={activeUser ? 'Buka Portal Anda' : 'Masuk atau Buat Akun'}
                    >
                        <span className="material-symbols-outlined text-[15px] sm:text-[17px] text-[#a7c9f8]">
                            {activeUser ? (isAdmin ? 'shield_person' : 'account_circle') : 'login'}
                        </span>
                        <span>
                            {activeUser ? `${shortName} ${isAdmin ? '(Admin)' : ''}` : 'Masuk / Daftar'}
                        </span>
                    </button>

                    {activeUser && onLogout && (
                        <button
                            type="button"
                            onClick={onLogout}
                            title="Keluar Sesi"
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-rose-300 hover:text-rose-200 hover:bg-rose-500/20 hover:border-rose-500/40 transition-all cursor-pointer"
                        >
                            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">logout</span>
                        </button>
                    )}
                </div>
            </div>
        </header>
    );
}
