import api from '../services/api';
import { useState, useRef } from 'react';
import { findUserByEmail, setActiveUser } from '../utils/authStorage';

export default function LoginPage({ onNavigate }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [remember, setRemember] = useState(false);
    const [error, setError] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [isVerified, setIsVerified] = useState(false);
    const [loading, setLoading] = useState(false);

    const passwordInputRef = useRef(null);

    // Interaksi Centang Cloudflare Turnstile
    const handleCloudflareClick = () => {
        if (isVerified || isVerifying) return;
        setIsVerifying(true);
        setTimeout(() => {
            setIsVerifying(false);
            setIsVerified(true);
            if (error && error.includes('verifikasi')) {
                setError('');
            }
        }, 600);
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        setError('');

        // 1. Jika form baru diisi sebagian atau kosong
        if (!email.trim() || !password) {
            setError('Email atau password salah');
            return;
        }

        // 2. Jika Cloudflare Turnstile belum dicentang
        if (!isVerified) {
            setError('Anda harus mencentang verifikasi keamanan terlebih dahulu');
            return;
        }

        // 3. Jika format email tidak valid atau password kurang dari 8 karakter
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim()) || password.length < 8) {
            setError('Email atau password salah');
            return;
        }

        setLoading(true);

        try {
            // Panggil API login backend lewat Axios
            const res = await api.post('/auth/login', {
                email: email.trim().toLowerCase(),
                password,
                remember_me: remember,
            });

            const { token, user } = res.data;
            if (token) localStorage.setItem('token', token);
            if (user) setActiveUser(user);

            setLoading(false);

            const role = String(user?.role || '').toLowerCase();
            const isStaff = role === 'admin' || role === 'superadmin';
            if (isStaff) {
                alert(`Login berhasil! Selamat datang Admin, ${user.full_name || email}`);
                onNavigate('admin');
            } else {
                alert(`Login berhasil! Selamat datang, ${user.full_name || email}`);
                onNavigate('customer');
            }
        } catch (err) {
            // Jika backend offline atau tidak merespons, coba fallback ke demo data lokal
            if (!err.response) {
                const foundUser = findUserByEmail(email);
                if (foundUser && foundUser.password === password) {
                    setLoading(false);
                    const role = String(foundUser.role || (foundUser.email.toLowerCase().includes('admin') ? 'Admin' : 'User')).toLowerCase();
                    const isStaff = role === 'admin' || role === 'superadmin';
                    const userObj = {
                        fullName: foundUser.fullName,
                        email: foundUser.email,
                        phone: foundUser.phone,
                        role: foundUser.role || (isStaff ? 'Admin' : 'User'),
                    };
                    setActiveUser(userObj);
                    if (isStaff) {
                        alert(`Login berhasil! Selamat datang Admin, ${foundUser.fullName}`);
                        onNavigate('admin');
                    } else {
                        alert(`Login berhasil! Selamat datang, ${foundUser.fullName}`);
                        onNavigate('customer');
                    }
                    return;
                }
            }

            setLoading(false);
            const msg = err.response?.data?.message || 'Email atau password salah';
            setError(msg);
        }
    };

    return (
        <div
            className="relative min-h-screen overflow-x-hidden font-sans text-white flex flex-col justify-between"
            style={{
                backgroundImage: `
                    linear-gradient(180deg, 
                        rgba(225, 230, 238, 0.45) 0%, 
                        rgba(168, 175, 185, 0.35) 30%, 
                        rgba(88, 96, 107, 0.58) 65%, 
                        rgba(22, 27, 34, 0.92) 100%
                    ),
                    url('/metallic-bg.jpg')
                `,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed',
                backgroundColor: '#525964',
            }}
        >
            {/* Background specular reflections (terang ke gelap metalik) */}
            <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(ellipse_90%_45%_at_50%_0%,rgba(255,255,255,0.45)_0%,transparent_65%),radial-gradient(ellipse_70%_40%_at_50%_50%,rgba(255,255,255,0.12)_0%,transparent_60%)]" />

            {/* Header: Seragam dengan Navbar Homescreen */}
            <header className="fixed top-0 w-full z-50 bg-[#18212c]/90 backdrop-blur-md border-b border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.25)]">
                <div className="h-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => onNavigate('home')}
                        className="group flex items-center cursor-pointer"
                    >
                        <div className="rounded-sm border-[2.5px] border-white px-2 py-0.5 text-center tracking-tighter text-white transition-colors duration-200 group-hover:bg-white group-hover:text-neutral-900">
                            <div className="font-display text-[13px] font-black leading-none">STUDIO</div>
                            <div className="font-display text-[13px] font-black leading-none">CUKUR</div>
                        </div>
                    </button>

                    <button
                        onClick={() => onNavigate('home')}
                        type="button"
                        className="metallic-glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wider text-slate-200 hover:text-white transition-all cursor-pointer"
                    >
                        <span className="material-symbols-outlined text-[15px]">arrow_back</span>
                        <span>Back to Home</span>
                    </button>
                </div>
            </header>

            {/* Main Form Container */}
            <main className="relative z-10 w-full pt-20 min-h-screen flex items-center justify-center px-4 py-8">
                <div className="w-full max-w-[390px] bg-[#161e29]/90 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.2)] p-6 sm:p-7">
                    {/* Header Card Brand */}
                    <div className="text-center flex flex-col items-center mb-5">
                        <h1 className="font-display font-black text-xl tracking-tight text-white uppercase drop-shadow-sm">
                            STUDIO CUKUR
                        </h1>
                        <p className="text-[11px] text-slate-300 mt-0.5 tracking-normal">
                            Privat room hairmaker by <span className="text-white font-medium">emha.fahmifu.</span>
                        </p>
                    </div>

                    {/* Pop-up / Banner Error Handling Merah Kaca */}
                    {error && (
                        <div className="flex items-center gap-2.5 p-3 rounded-lg text-xs mb-4 border border-red-500/40 bg-[#3b2024]/90 text-[#e8a5ac] backdrop-blur-sm animate-fadeIn shadow-sm">
                            <span className="material-symbols-outlined text-[18px] shrink-0 text-red-300">error</span>
                            <p className="leading-relaxed text-[#e8a5ac] font-medium">{error}</p>
                        </div>
                    )}

                    {/* Sub Header Card */}
                    <div className="flex items-start justify-between pb-3 mb-4 border-b border-white/10">
                        <div>
                            <h2 className="font-display font-bold text-sm text-white tracking-wide uppercase">LOGIN</h2>
                            <p className="text-[11px] text-slate-400 mt-0.5">Masuk untuk akses lebih lengkap</p>
                        </div>
                    </div>

                    {/* Form Component: noValidate mencegah tooltip bawaan browser yang merusak tampilan */}
                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                        {/* Field: Email */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[11px] font-bold text-slate-300 tracking-wider uppercase" htmlFor="email">
                                Email
                            </label>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[17px]">
                                    mail
                                </span>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        if (error) setError('');
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            passwordInputRef.current?.focus();
                                        }
                                    }}
                                    placeholder=" nama@gmail.com"
                                    className="w-full h-11 bg-[#0f141c] text-white placeholder:text-slate-500 text-xs sm:text-sm rounded-xl pl-9 pr-3 border border-white/15 focus:border-slate-200 focus:bg-[#0f141c] focus:outline-none focus:ring-2 focus:ring-white/20 focus:shadow-[0_0_15px_rgba(255,255,255,0.2),inset_0_1px_1px_rgba(255,255,255,0.12)] active:scale-[0.99] transition-all duration-200"
                                />
                            </div>
                        </div>

                        {/* Field: Password */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[11px] font-bold text-slate-300 tracking-wider uppercase" htmlFor="password">
                                Password
                            </label>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[17px]">
                                    lock
                                </span>
                                <input
                                    ref={passwordInputRef}
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        if (error) setError('');
                                    }}
                                    placeholder=" Minimal 8 karakter"
                                    className="w-full h-11 bg-[#0f141c] text-white placeholder:text-slate-500 text-xs sm:text-sm rounded-xl pl-9 pr-10 border border-white/15 focus:border-slate-200 focus:bg-[#0f141c] focus:outline-none focus:ring-2 focus:ring-white/20 focus:shadow-[0_0_15px_rgba(255,255,255,0.2),inset_0_1px_1px_rgba(255,255,255,0.12)] active:scale-[0.99] transition-all duration-200"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[17px]">
                                        {showPassword ? 'visibility_off' : 'visibility'}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Opsi: Lupa Password & Ingat Saya */}
                        <div className="flex items-center justify-between pt-0.5 text-xs">
                            <button
                                type="button"
                                onClick={() => onNavigate('forgot-password')}
                                className="text-[11px] text-slate-400 hover:text-white transition-colors underline-offset-4 hover:underline cursor-pointer"
                            >
                                Lupa Password?
                            </button>
                            <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={remember}
                                    onChange={(e) => setRemember(e.target.checked)}
                                    className="w-3.5 h-3.5 rounded bg-[#0f141c] border-white/20 accent-slate-300 cursor-pointer"
                                />
                                <span className="text-[11px] text-slate-400">Ingat Saya</span>
                            </label>
                        </div>

                        {/* Widget Cloudflare Interaktif */}
                        <div
                            onClick={handleCloudflareClick}
                            className={`w-full py-2.5 px-3.5 rounded-xl border transition-all cursor-pointer select-none flex items-center justify-between shadow-sm ${isVerified
                                ? 'bg-[#121922] border-emerald-500/40'
                                : 'bg-[#0f141c]/90 border-white/10 hover:border-white/25'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isVerified
                                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400'
                                        : 'border-white/30 bg-[#25303d] hover:border-blue-300'
                                        }`}
                                >
                                    {isVerifying ? (
                                        <span className="material-symbols-outlined text-blue-400 text-[14px] animate-spin">
                                            progress_activity
                                        </span>
                                    ) : isVerified ? (
                                        <span className="material-symbols-outlined text-emerald-400 text-[16px] font-bold">
                                            check
                                        </span>
                                    ) : null}
                                </div>
                                <span className="text-xs text-slate-200 font-medium">
                                    Verifikasi bahwa Anda adalah manusia
                                </span>
                            </div>
                            <div className="flex flex-col items-end opacity-75">
                                <span className="text-[10px] font-bold text-slate-200 tracking-wider uppercase">CLOUDFLARE</span>
                                <span className="text-[9px] text-slate-400">Privasi • Syarat</span>
                            </div>
                        </div>

                        {/* Tombol Masuk */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="mt-1 w-full h-11 rounded-lg bg-white text-neutral-900 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg hover:bg-slate-100 active:scale-[0.98] transition-all cursor-pointer"
                        >
                            <span>{loading ? 'Memproses...' : 'MASUK'}</span>
                            <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
                        </button>
                    </form>

                    {/* Redirection Link ke Register */}
                    <div className="text-center mt-5 pt-3 border-t border-white/5">
                        <p className="text-xs text-slate-400">
                            Belum punya akun?
                            <button
                                type="button"
                                onClick={() => onNavigate('register')}
                                className="font-semibold text-blue-300 hover:text-blue-200 transition-colors hover:underline ml-1 cursor-pointer text-xs"
                            >
                                Daftar Sekarang
                            </button>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
