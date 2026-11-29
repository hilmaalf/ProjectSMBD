import { useState } from 'react';
import AdminLiveAntreanView from './AdminLiveAntreanView';
import AdminLayananProdukView from './AdminLayananProdukView';
import AdminInventarisView from './AdminInventarisView';
import AdminRekapOmsetView from './AdminRekapOmsetView';
import AdminJadwalLiburView from './AdminJadwalLiburView';

const NAV_ITEMS = [
  { id: 'live-antrean', label: 'Live Antrean', icon: 'view_kanban' },
  { id: 'layanan-produk', label: 'Layanan & Produk', icon: 'content_cut' },
  { id: 'inventaris', label: 'Inventaris & Stok', icon: 'inventory_2' },
  { id: 'rekap-omset', label: 'Rekap & Omset', icon: 'payments' },
  { id: 'jadwal-libur', label: 'Jadwal & Libur', icon: 'event_busy' },
];

interface AdminPortalProps {
  initialTab?: string;
  onNavigateHome?: () => void;
  onNavigateCustomer?: () => void;
  onLogout?: () => void;
}

export default function AdminPortal({
  initialTab = 'live-antrean',
  onNavigateHome,
  onNavigateCustomer,
  onLogout,
}: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [shopStatus, setShopStatus] = useState('BUKA'); // 'BUKA' | 'TUTUP'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleShopStatus = () => {
    setShopStatus((prev) => (prev === 'BUKA' ? 'TUTUP' : 'BUKA'));
  };

  return (
    <div className="customer-metallic-flow min-h-screen text-neutral-900 font-body relative flex flex-col selection:bg-slate-700 selection:text-white">
      {/* Dynamic light reflection following cursor over metallic aluminium surface */}
      <div className="cursor-spotlight-overlay" aria-hidden="true" />

      {/* Sidebar Overlay for Mobile */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Left Sidebar with Glass Metallic Effect */}
      <aside
        className={`fixed left-0 top-0 h-full w-72 z-50 flex flex-col justify-between metallic-glass bg-[#18212c]/95 backdrop-blur-2xl border-r border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-transform duration-300 ease-in-out ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        {/* Right specular hairline stroke */}
        <div className="absolute inset-y-0 right-0 w-[1.5px] bg-gradient-to-b from-transparent via-white/20 to-transparent pointer-events-none" />
        <div className="flex flex-col">
          {/* Logo / Brand Header with Interactive Hover (Turns White) */}
          <div className="h-20 px-6 flex items-center justify-between border-b border-white/10 bg-[#131922]/80 backdrop-blur-md">
            <button
              type="button"
              onClick={onNavigateHome}
              className="group flex items-center gap-3 cursor-pointer text-left transition-all duration-200"
              title="Ke Beranda Studio Cukur"
            >
              {/* Box logo turns solid white on hover, text turns black, matching homescreen */}
              <div className="rounded-sm border-[2.5px] border-white px-2.5 py-1 text-center tracking-tighter text-white transition-all duration-200 group-hover:bg-white group-hover:text-neutral-900 group-hover:shadow-[0_0_18px_rgba(255,255,255,0.45)] group-hover:scale-105 active:scale-95">
                <div className="font-display text-[13px] font-black leading-none group-hover:text-neutral-900 transition-colors">
                  STUDIO
                </div>
                <div className="font-display text-[13px] font-black leading-none group-hover:text-neutral-900 transition-colors">
                  CUKUR
                </div>
              </div>

              <div className="flex flex-col">
                <span className="font-headline font-black text-xs uppercase tracking-wider text-white group-hover:text-[#a7c9f8] transition-colors leading-tight">
                  ADMIN DASHBOARD
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Status Bar with Interactive Glass Glow & Tactile Scale */}
          <div className="px-5 py-4">
            <div className="group/status flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#131922]/90 border border-white/10 shadow-inner transition-all duration-300 ease-out hover:scale-[1.02] hover:-translate-y-0.5 hover:border-[#a7c9f8]/40 hover:bg-[#18212d] hover:shadow-[0_10px_25px_rgba(0,0,0,0.35),0_0_15px_rgba(167,201,248,0.15)]">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${shopStatus === 'BUKA' ? 'bg-emerald-400' : 'bg-rose-400'
                      }`}
                  ></span>
                  <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${shopStatus === 'BUKA'
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : 'bg-rose-400 shadow-[0_0_8px_#f43f5e]'
                      }`}
                  ></span>
                </span>
                <span className="font-headline text-xs font-bold tracking-wider text-white">
                  STATUS: {shopStatus}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleShopStatus}
                className="px-3 py-1 text-[10px] font-headline font-bold uppercase rounded-lg bg-white/10 text-slate-200 hover:bg-white hover:text-neutral-900 transition-all duration-200 cursor-pointer border border-white/10 hover:shadow-[0_0_10px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95"
              >
                Ubah
              </button>
            </div>
          </div>

          {/* Navigation Links with Glass Effect & Hover Glow */}
          <nav className="px-3.5 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-200 text-xs font-headline uppercase tracking-wider font-bold cursor-pointer group active:scale-98 ${isActive
                    ? 'bg-white text-neutral-900 shadow-[0_4px_20px_rgba(255,255,255,0.25)] font-black border border-white scale-[1.02]'
                    : 'text-slate-300 hover:text-white hover:bg-white/10 hover:border-white/20 border border-transparent hover:shadow-[0_0_15px_rgba(167,201,248,0.15)] hover:translate-x-1'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`material-symbols-outlined text-[19px] transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-neutral-900' : 'text-[#9cb4cc] group-hover:text-[#a7c9f8]'
                        }`}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {isActive ? (
                    <span className="w-1.5 h-4 rounded-full bg-[#a7c9f8] shadow-[0_0_8px_#a7c9f8]"></span>
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-transparent group-hover:bg-[#a7c9f8]/60 transition-colors"></span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Portal Switchers & Logout */}
        <div className="p-4 border-t border-white/10 space-y-2 bg-[#131922]/80 backdrop-blur-md">
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-headline font-bold uppercase tracking-wider text-slate-300 hover:bg-white/10 hover:text-white transition-all duration-200 cursor-pointer border border-transparent hover:border-white/15 hover:scale-[1.02] active:scale-98"
          >
            <span className="material-symbols-outlined text-[18px]">home</span>
            <span>Ke Beranda</span>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-headline font-bold uppercase tracking-wider text-rose-300/80 hover:bg-rose-500/15 hover:text-rose-200 transition-all duration-200 cursor-pointer border border-transparent hover:border-rose-500/30 hover:scale-[1.02] active:scale-98"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span>Keluar</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Area */}
      <div className="lg:pl-72 flex-1 flex flex-col">
        {/* Top Header */}
        <header className="fixed top-0 left-0 lg:left-72 right-0 h-20 bg-[#18212c]/90 backdrop-blur-xl z-40 border-b border-white/10 shadow-lg">
          {/* Top specular hairline stroke */}
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
          <div className="h-20 w-full px-4 lg:px-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/5 text-slate-300 hover:text-white cursor-pointer hover:bg-white/10 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">menu</span>
              </button>
              <span className="font-headline font-black text-xs sm:text-sm tracking-wider uppercase text-white">
                STUDIO CUKUR - ADMIN CONSOLE
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="group/user flex items-center gap-3 p-1.5 rounded-2xl hover:bg-white/5 transition-all duration-200 cursor-default">
                <div className="w-9 h-9 rounded-xl bg-[#232d3b] border border-white/15 flex items-center justify-center text-white shadow-sm transition-all duration-300 ease-out group-hover/user:scale-110 group-hover/user:border-[#a7c9f8]/50 group-hover/user:shadow-[0_0_12px_rgba(167,201,248,0.25)]">
                  <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">person</span>
                </div>
                <div className="hidden sm:flex flex-col text-left leading-tight">
                  <span className="font-headline text-xs font-bold text-white">
                    Mas Fahmi
                  </span>
                  <span className="font-headline text-[10px] uppercase tracking-wider text-[#9cb4cc] font-bold">
                    ADMIN
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Main Body with Smooth Fade-Slide Transition */}
        <main className="relative pt-20 flex-1 flex flex-col">
          <div key={activeTab} className="w-full flex-1 flex flex-col animate-fadeSlide">
            {activeTab === 'live-antrean' && <AdminLiveAntreanView />}
            {activeTab === 'layanan-produk' && <AdminLayananProdukView />}
            {activeTab === 'inventaris' && <AdminInventarisView />}
            {activeTab === 'rekap-omset' && <AdminRekapOmsetView />}
            {activeTab === 'jadwal-libur' && <AdminJadwalLiburView />}
          </div>
        </main>
      </div>
    </div>
  );
}
