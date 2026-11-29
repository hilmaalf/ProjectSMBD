import { useState } from 'react';
import CustomerAntreanView from './CustomerAntreanView';
import CustomerBookingView from './CustomerBookingView';
import CustomerPricelistView from './CustomerPricelistView';
import CustomerShopView from './CustomerShopView';
import CustomerRiwayatView from './CustomerRiwayatView';
import CustomerTiketSayaView from './CustomerTiketSayaView';
import TicketModal from './modals/TicketModal';
import SlotUnavailableModal from './modals/SlotUnavailableModal';
import CancelBookingModal from './modals/CancelBookingModal';
import ReviewModal from './modals/ReviewModal';
import { getActiveUser, clearActiveUser } from '../../utils/authStorage';

const NAV_TABS = [
  { id: 'antrean', label: 'ANTREAN' },
  { id: 'booking', label: 'BOOKING' },
  { id: 'pricelist', label: 'PRICELIST' },
  { id: 'shop', label: 'SHOP' },
  { id: 'riwayat', label: 'RIWAYAT' },
  { id: 'tiket-saya', label: 'TIKET SAYA' },
];

export default function CustomerPortal({
  initialTab = 'antrean',
  onLogout,
  onNavigateHome,
  onNavigateAdmin,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewTicketInfo] = useState({ code: 'A-014', service: 'Haircut Signature' });
  const [selectedTicketCode, setSelectedTicketCode] = useState('A-05');

  const activeUser = getActiveUser();
  const userName = activeUser?.fullName || 'Andre Bagus';
  const role = String(activeUser?.role || '').toLowerCase();
  const isAdmin = role === 'admin' || role === 'superadmin';

  const handleTabChange = (tab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    clearActiveUser();
    if (onLogout) {
      onLogout();
    } else if (onNavigateHome) {
      onNavigateHome();
    }
  };

  const handleOpenTicket = (code) => {
    setSelectedTicketCode(code || 'A-05');
    setIsTicketModalOpen(true);
  };

  const handleBookingSuccess = () => {
    setSelectedTicketCode('A-05');
    setActiveTab('tiket-saya');
    setIsTicketModalOpen(true);
  };

  return (
    <div className="customer-metallic-flow font-body text-neutral-900 min-h-screen flex flex-col selection:bg-slate-700 selection:text-white">
      {/* Dynamic light reflection following cursor over metallic aluminium surface */}
      <div className="cursor-spotlight-overlay" aria-hidden="true" />

      {/* ================= DESKTOP & MOBILE HEADER ================= */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#18212c]/90 backdrop-blur-xl border-b border-white/10 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo: Hover turns background solid white and text black like homescreen */}
          <button
            type="button"
            onClick={() => {
              if (onNavigateHome) {
                onNavigateHome();
              } else {
                handleTabChange('antrean');
              }
            }}
            className="group flex items-center shrink-0 cursor-pointer text-left"
            title="Studio Cukur Boyolali"
          >
            <div className="rounded-sm border-[2.5px] border-white px-2.5 py-1 text-center tracking-tighter text-white transition-colors duration-200 group-hover:bg-white group-hover:text-neutral-900">
              <div className="font-display text-[14px] font-black leading-none group-hover:text-neutral-900 transition-colors">
                STUDIO
              </div>
              <div className="font-display text-[14px] font-black leading-none group-hover:text-neutral-900 transition-colors">
                CUKUR
              </div>
            </div>
          </button>

          {/* Desktop Navigation Links with Smooth Active Transitions & Glow */}
          <nav className="hidden md:flex items-center gap-2 font-headline text-xs uppercase tracking-wider">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`relative px-4 py-2 rounded-xl transition-all duration-200 cursor-pointer active:scale-95 ${isActive
                    ? 'bg-white/20 text-white border border-white/30 shadow-[0_2px_14px_rgba(255,255,255,0.18)] font-black'
                    : 'text-slate-300 hover:text-white hover:bg-white/10 border border-transparent font-bold'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* User Profile Capsule with Person Icon & Name Placement */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="group/user flex items-center gap-3 p-1.5 rounded-2xl hover:bg-white/5 transition-all duration-200 cursor-default">
              <div className="w-9 h-9 rounded-xl bg-[#232d3b] border border-white/15 flex items-center justify-center text-white shadow-sm transition-all duration-300 ease-out group-hover/user:scale-110 group-hover/user:border-[#a7c9f8]/50 group-hover/user:shadow-[0_0_12px_rgba(167,201,248,0.25)]">
                <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">person</span>
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight">
                <span className="font-headline text-xs font-bold text-white">
                  {userName}
                </span>
                <span className="font-headline text-[10px] uppercase tracking-wider text-[#9cb4cc] font-bold">
                  {isAdmin ? 'ADMIN' : 'CUSTOMER'}
                </span>
              </div>
            </div>

            {isAdmin && onNavigateAdmin && (
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="w-9 h-9 rounded-xl bg-[#232d3b] hover:bg-[#2b3747] border border-white/15 flex items-center justify-center text-white hover:border-[#a7c9f8]/40 hover:shadow-[0_0_15px_rgba(167,201,248,0.25)] transition-all cursor-pointer active:scale-95"
                title="Masuk ke Konsol Admin"
              >
                <span className="material-symbols-outlined text-[18px] text-slate-300">admin_panel_settings</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-[#232d3b] hover:bg-rose-500/15 text-xs text-slate-300 hover:text-rose-200 border border-white/10 hover:border-rose-500/30 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm"
              title="Keluar"
            >
              <span className="material-symbols-outlined text-[16px]">logout</span>
              <span className="hidden lg:inline text-[11px] font-headline uppercase font-bold">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT VIEW WITH SMOOTH TRANSITION ================= */}
      <main className="pt-20 flex-1 flex flex-col">
        <div key={activeTab} className="w-full flex-1 flex flex-col animate-fadeSlide">
          {activeTab === 'antrean' && (
            <CustomerAntreanView
              onOpenTicket={() => handleOpenTicket('A-05')}
              onCancelTicket={() => setIsCancelModalOpen(true)}
            />
          )}
          {activeTab === 'booking' && (
            <CustomerBookingView
              onSlotFull={() => setIsSlotModalOpen(true)}
              onBookingSuccess={handleBookingSuccess}
            />
          )}
          {activeTab === 'pricelist' && (
            <CustomerPricelistView onNavigateToBooking={() => handleTabChange('booking')} />
          )}
          {activeTab === 'shop' && <CustomerShopView />}
          {activeTab === 'riwayat' && (
            <CustomerRiwayatView
              onOpenTicket={(code) => handleOpenTicket(code || 'A-014')}
            />
          )}
          {activeTab === 'tiket-saya' && (
            <CustomerTiketSayaView
              onCancelTicket={() => {
                setSelectedTicketCode('A-05');
                setIsCancelModalOpen(true);
              }}
            />
          )}
        </div>
      </main>

      {/* ================= MOBILE BOTTOM NAVIGATION ================= */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#161e29]/95 backdrop-blur-xl border-t border-white/10 py-1.5 px-2 flex items-center justify-around shadow-2xl">
        <button
          type="button"
          onClick={() => handleTabChange('antrean')}
          className={`flex flex-col items-center py-1 px-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === 'antrean' ? 'text-[#9cb4cc] font-bold' : 'text-slate-400 hover:text-white'
            }`}
        >
          <span className="material-symbols-outlined text-[20px]">door_front</span>
          <span className="text-[10px] font-headline mt-0.5 uppercase">Antrean</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('booking')}
          className={`flex flex-col items-center py-1 px-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === 'booking' ? 'text-[#9cb4cc] font-bold' : 'text-slate-400 hover:text-white'
            }`}
        >
          <span className="material-symbols-outlined text-[20px]">calendar_month</span>
          <span className="text-[10px] font-headline mt-0.5 uppercase">Booking</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('pricelist')}
          className={`flex flex-col items-center py-1 px-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === 'pricelist' ? 'text-[#9cb4cc] font-bold' : 'text-slate-400 hover:text-white'
            }`}
        >
          <span className="material-symbols-outlined text-[20px]">format_list_bulleted</span>
          <span className="text-[10px] font-headline mt-0.5 uppercase">Harga</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('shop')}
          className={`flex flex-col items-center py-1 px-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === 'shop' ? 'text-[#9cb4cc] font-bold' : 'text-slate-400 hover:text-white'
            }`}
        >
          <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
          <span className="text-[10px] font-headline mt-0.5 uppercase">Shop</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('riwayat')}
          className={`flex flex-col items-center py-1 px-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === 'riwayat' ? 'text-[#9cb4cc] font-bold' : 'text-slate-400 hover:text-white'
            }`}
        >
          <span className="material-symbols-outlined text-[20px]">history</span>
          <span className="text-[10px] font-headline mt-0.5 uppercase">Riwayat</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('tiket-saya')}
          className={`flex flex-col items-center py-1 px-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === 'tiket-saya' ? 'text-[#9cb4cc] font-bold' : 'text-slate-400 hover:text-white'
            }`}
        >
          <span className="material-symbols-outlined text-[20px]">confirmation_number</span>
          <span className="text-[10px] font-headline mt-0.5 uppercase">Tiket</span>
        </button>
      </nav>

      {/* ================= FOOTER ================= */}
      <footer className="w-full bg-[#161e29]/95 backdrop-blur-md mt-16 pb-16 md:pb-6 border-t border-white/10 text-slate-300">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex flex-col space-y-1.5">
              <div className="flex items-center gap-2 text-white font-headline font-bold text-xs uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">storefront</span>
                <span>LOKASI STUDIO</span>
              </div>
              <p className="font-body text-xs text-slate-300">
                Griya pasific Indah E16 , Randusari, Teras, Boyolali
              </p>
            </div>
            <div className="flex flex-col space-y-1.5">
              <div className="flex items-center gap-2 text-white font-headline font-bold text-xs uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">schedule</span>
                <span>JAM OPERASIONAL</span>
              </div>
              <p className="font-body text-xs text-slate-300">
                Rabu - Sabtu: <strong className="text-white font-bold">08.00 - 12.30 WIB</strong>
              </p>
            </div>
            <div className="flex flex-col space-y-1.5">
              <div className="flex items-center gap-2 text-white font-headline font-bold text-xs uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">chat</span>
                <span>WHATSAPP &amp; BANTUAN</span>
              </div>
              <p className="font-body text-xs text-slate-300">
                Hubungi kami : <strong className="text-white font-bold tabular-nums">+62 815-4834-0065</strong>
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* ================= MODALS ================= */}
      <TicketModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        ticketData={{
          token: selectedTicketCode,
          nama: userName,
          tanggal: 'Rabu, 26 Okt 2026',
          waktu: '10.15 WIB (Sesi 03)',
          layanan: 'Haircut Signature',
          total: 'Rp 45.000',
          status: 'TERKONFIRMASI',
        }}
      />

      <SlotUnavailableModal
        isOpen={isSlotModalOpen}
        onClose={() => setIsSlotModalOpen(false)}
        onViewQueue={() => {
          setIsSlotModalOpen(false);
          handleTabChange('antrean');
        }}
        slotTime="09.30 - 10.15 WIB"
        slotDate="Kamis, 27 Oktober 2026"
      />

      <CancelBookingModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={() => {
          handleTabChange('antrean');
        }}
        ticketCode={selectedTicketCode}
        ticketTime="10.15 WIB"
      />

      <ReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        ticketCode={reviewTicketInfo.code}
        serviceName={reviewTicketInfo.service}
      />
    </div>
  );
}

export { CustomerPortal };
