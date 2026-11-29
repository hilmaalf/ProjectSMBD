import { useState, useEffect } from 'react';
import { getActiveUser } from '../../utils/authStorage';
import { getStudioQueueClosed, subscribeStudioQueueStatus } from '../../utils/studioStorage';

const SERVICES = [
  {
    id: 'haircut-wash',
    category: 'HAIRCUT',
    name: 'Haircut (Hairwash, Styling)',
    duration: '35 Menit',
    price: 45000,
  },
  {
    id: 'haircut-only',
    category: 'HAIRCUT',
    name: 'Haircut Only (Blow and Dry, Styling)',
    duration: '25 Menit',
    price: 35000,
  },
  {
    id: 'smooth-keratin',
    category: 'KERATIN',
    name: 'Smooth Keratin Service',
    duration: '3 Jam',
    price: 255000,
  },
  {
    id: 'long-hair-keratin',
    category: 'KERATIN',
    name: 'Long Hair Keratin Treatment',
    duration: '3 Jam',
    price: 450000,
  },
  {
    id: 'messy-perm',
    category: 'PERM',
    name: 'Messy Perm Top Texture',
    duration: '2,5 Jam',
    price: 200000,
  },
  {
    id: 'perming-full',
    category: 'PERM',
    name: 'Perming Full Modern',
    duration: '2,5 - 3 Jam',
    price: 300000,
  },
  {
    id: 'design-perm',
    category: 'PERM',
    name: 'Design Perm Custom',
    duration: '2,5 - 3 Jam',
    price: 250000,
  },
  {
    id: 'rootlift',
    category: 'PERM',
    name: 'Rootlift Perm',
    duration: '30 Menit',
    price: 100000,
  },
  {
    id: 'down-perm',
    category: 'PERM',
    name: 'Down Perm Sides',
    duration: '30 Menit',
    price: 75000,
  },
];

const DATES = [
  { id: '2026-10-26', day: 'RABU', date: '26', month: 'OKT', badge: 'HARI INI' },
  { id: '2026-10-27', day: 'KAMIS', date: '27', month: 'OKT' },
  { id: '2026-10-28', day: 'JUMAT', date: '28', month: 'OKT' },
  { id: '2026-10-29', day: 'SABTU', date: '29', month: 'OKT' },
];

const TIME_SLOTS = [
  { id: '0800', time: '08.00 - 08.45 WIB', available: true, slotInfo: 'Slot Tersedia' },
  { id: '0845', time: '08.45 - 09.30 WIB', available: true, slotInfo: 'Slot Tersedia' },
  { id: '0930', time: '09.30 - 10.15 WIB', available: false, slotInfo: 'Penuh (A-012)' },
  { id: '1015', time: '10.15 - 11.00 WIB', available: true, slotInfo: 'Slot Tersedia' },
  { id: '1100', time: '11.00 - 11.45 WIB', available: true, slotInfo: 'Slot Tersedia' },
  { id: '1145', time: '11.45 - 12.30 WIB', available: true, slotInfo: 'Slot Tersedia' },
];

export default function CustomerBookingView({
  onSlotFull,
  onBookingSuccess,
}) {
  const activeUser = getActiveUser();
  const userName = activeUser?.fullName || 'Andre Bagus';

  const [selectedDate, setSelectedDate] = useState('2026-10-26');
  const [selectedServiceId, setSelectedServiceId] = useState('haircut-wash');
  const [selectedSlotId, setSelectedSlotId] = useState('1015');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isQueueClosed, setIsQueueClosed] = useState(getStudioQueueClosed);

  useEffect(() => {
    return subscribeStudioQueueStatus((isClosed) => {
      setIsQueueClosed(isClosed);
    });
  }, []);

  const selectedService = SERVICES.find((s) => s.id === selectedServiceId) || SERVICES[0];
  const selectedDateObj = DATES.find((d) => d.id === selectedDate) || DATES[0];
  const selectedSlot = TIME_SLOTS.find((s) => s.id === selectedSlotId);

  const handleSlotClick = (slot) => {
    if (!slot.available) {
      onSlotFull();
    } else {
      setSelectedSlotId(slot.id);
    }
  };

  const handleConfirmBooking = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onBookingSuccess();
    }, 700);
  };

  return (
    <div className="w-full max-w-full min-w-0 bg-transparent flex-grow overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-8 pb-28 sm:pb-16 flex-1 flex flex-col min-w-0">
        {/* Page Header Section (On Light Metallic Background) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 pb-3 sm:pb-4 border-b border-black/10">
          <div className="space-y-1 sm:space-y-1.5">
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              RESERVASI JADWAL
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              BOOKING TREATMENT
            </h1>
            <p className="font-body text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Pilih tanggal, menu potongan rambut, dan jam giliran Anda. Bebas antre, langsung dilayani di studio.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#18212c]/90 border border-white/15 px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-white shadow-md backdrop-blur-sm">
            <span className="material-symbols-outlined text-[#7b92ad] text-sm">schedule</span>
            <span>Jam Operasional: <strong className="text-white font-bold">08.00 – 12.30 WIB</strong></span>
          </div>
        </div>

        {/* Operational Suspension Notice Banner if closed */}
        {isQueueClosed && (
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#201518]/95 border border-rose-500/40 text-rose-200 text-xs shadow-lg backdrop-blur-md animate-fadeSlide">
            <span className="material-symbols-outlined text-rose-400 text-xl shrink-0 animate-pulse">pause_circle</span>
            <div>
              <span className="font-headline font-black uppercase tracking-wider text-rose-300 mr-2">
                Pemberitahuan:
              </span>
              <span className="text-slate-200">
                Penerimaan antrean dan reservasi booking online saat ini <strong>ditutup / ditangguhkan sementara</strong> (studio penuh atau sedang istirahat operasional). Silakan pantau kembali nanti saat sesi baru dibuka.
              </span>
            </div>
          </div>
        )}

        {/* Main Two-Column Workflow Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-start">
          {/* LEFT WORKFLOW COLUMN (7 / 12) */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4 sm:gap-8">
            {/* 1. PILIH TANGGAL KUNJUNGAN */}
            <div className="flex flex-col gap-2.5 sm:gap-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-[#18212c] border border-white/15 flex items-center justify-center text-[10px] sm:text-xs font-headline font-bold text-white shadow-sm">
                    1
                  </span>
                  <h2 className="font-headline text-xs sm:text-base font-black text-neutral-900 tracking-wide uppercase">
                    PILIH TANGGAL KUNJUNGAN
                  </h2>
                </div>
                <span className="font-label text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-wider">OKTOBER 2026</span>
              </div>

              {/* Date Ribbon Picker */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
                {DATES.map((d) => {
                  const isSelected = selectedDate === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDate(d.id)}
                      className={`group relative flex flex-col items-center justify-center p-2 sm:p-3.5 rounded-lg sm:rounded-2xl transition-all duration-300 ease-out text-left cursor-pointer hover:-translate-y-1 hover:scale-[1.03] active:scale-95 shadow-md ${isSelected
                        ? 'bg-[#18212c] border-2 border-[#7b92ad] shadow-[0_12px_30px_rgba(0,0,0,0.35),0_0_20px_rgba(123,146,173,0.3)] text-white'
                        : 'metallic-glass bg-[#1c2432]/95 border border-white/20 text-slate-300 hover:border-slate-300/40 hover:bg-[#1c2635] hover:text-white hover:shadow-[0_12px_24px_rgba(0,0,0,0.35),0_0_16px_rgba(155,183,212,0.2)]'
                        }`}
                    >
                      {d.badge && (
                        <span className="absolute -top-2.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-label font-bold uppercase tracking-wider bg-[#7791ad] text-[#0f1722] shadow-sm">
                          {d.badge}
                        </span>
                      )}
                      <span className="font-label text-[9px] sm:text-[11px] font-bold tracking-wider text-slate-400 group-hover:text-[#9cb4cc]">{d.day}</span>
                      <span className="font-headline text-xl sm:text-3xl font-black text-white tabular-nums my-0.5 transition-transform duration-300 ease-out group-hover:scale-105">
                        {d.date}
                      </span>
                      <span className="font-label text-[8px] sm:text-[10px] text-slate-400 uppercase font-bold">{d.month}</span>
                    </button>
                  );
                })}
              </div>
            </div>

              {/* 2. PILIH LAYANAN */}
              <div className="flex flex-col gap-2.5 sm:gap-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-[#18212c] border border-white/15 flex items-center justify-center text-[10px] sm:text-xs font-headline font-bold text-white shadow-sm">
                      2
                    </span>
                    <h2 className="font-headline text-xs sm:text-base font-black text-neutral-900 tracking-wide uppercase">
                      PILIH TREATMENT
                    </h2>
                  </div>
                  <span className="font-label text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-wider">HARGA</span>
                </div>

                <div className="max-h-[250px] sm:max-h-[350px] overflow-y-auto pr-1 sm:pr-1.5 space-y-1.5 sm:space-y-2 [scrollbar-width:thin] [scrollbar-color:rgba(123,146,173,0.5)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-black/20 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
                  {SERVICES.map((srv) => {
                    const isSelected = selectedServiceId === srv.id;
                    return (
                      <div
                        key={srv.id}
                        onClick={() => setSelectedServiceId(srv.id)}
                        className={`group relative flex items-center justify-between p-2.5 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl cursor-pointer transition-all duration-200 ease-out border shadow-md hover:scale-[1.015] hover:-translate-y-0.5 active:scale-[0.99] ${isSelected
                          ? 'bg-[#18212c] border-2 border-[#7b92ad] text-white shadow-[0_8px_24px_rgba(0,0,0,0.35),0_0_16px_rgba(123,146,173,0.25)]'
                          : 'metallic-glass bg-[#1c2432]/95 border border-white/20 text-slate-300 hover:border-slate-300/40 hover:bg-[#1c2635] hover:text-white hover:shadow-[0_8px_20px_rgba(0,0,0,0.35),0_0_12px_rgba(155,183,212,0.18)]'
                          }`}
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'border-[#7b92ad] bg-[#7b92ad]' : 'border-white/30 bg-transparent'
                              }`}
                          >
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-neutral-900" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                              <span className="text-[9px] sm:text-[10px] font-label font-bold text-slate-400 uppercase tracking-wider">
                                {srv.category}
                              </span>
                              <span className="text-slate-600 text-[10px] sm:text-xs">•</span>
                              <span className="text-[9px] sm:text-[10px] font-label font-bold text-[#9cb4cc] uppercase tracking-wider">
                                {srv.duration}
                              </span>
                            </div>
                            <h3 className="font-headline font-bold text-xs sm:text-sm text-white group-hover:text-blue-100 transition-colors leading-snug truncate sm:whitespace-normal">
                              {srv.name}
                            </h3>
                          </div>
                        </div>

                        <div className="text-right shrink-0 pl-2 sm:pl-3">
                          <span className="font-headline font-black text-xs sm:text-base text-[#9cb4cc] tabular-nums block transition-transform duration-200 ease-out group-hover:scale-105 group-hover:text-blue-300">
                            Rp {srv.price.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. PILIH BLOK WAKTU (SLOT TERSEDIA) */}
              <div className="flex flex-col gap-2.5 sm:gap-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-[#18212c] border border-white/15 flex items-center justify-center text-[10px] sm:text-xs font-headline font-bold text-white shadow-sm">
                      3
                    </span>
                    <h2 className="font-headline text-xs sm:text-base font-black text-neutral-900 tracking-wide uppercase">
                      PILIH BLOK WAKTU PELAYANAN
                    </h2>
                  </div>
                  <span className="font-label text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-wider">Tutup 12.30 WIB</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {TIME_SLOTS.map((slot) => {
                    const isSelected = selectedSlotId === slot.id && slot.available;
                    const isFull = !slot.available;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => handleSlotClick(slot)}
                        className={`group relative flex flex-col p-2 sm:p-3.5 rounded-lg sm:rounded-2xl text-left transition-all duration-300 ease-out backdrop-blur-md shadow-md border cursor-pointer hover:-translate-y-1 hover:scale-[1.03] active:scale-95 ${isFull
                          ? 'bg-[#181515]/90 border-red-500/30 opacity-75 hover:border-red-500/60'
                          : isSelected
                            ? 'bg-[#18212c] border-2 border-[#7b92ad] text-white shadow-[0_12px_25px_rgba(0,0,0,0.35),0_0_20px_rgba(123,146,173,0.25)]'
                            : 'metallic-glass bg-[#1c2432]/95 border border-white/20 hover:border-slate-300/40 hover:bg-[#1a2332] text-white hover:shadow-[0_12px_24px_rgba(0,0,0,0.35),0_0_16px_rgba(155,183,212,0.2)]'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-1 sm:mb-1.5">
                          <span
                            className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${isFull ? 'bg-red-400' : isSelected ? 'bg-[#7b92ad] animate-ping' : 'bg-emerald-400'
                              }`}
                          />
                          <span
                            className={`text-[8px] sm:text-[9px] font-label font-bold uppercase tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full ${isFull
                              ? 'bg-red-950 text-red-300 border border-red-800/40'
                              : 'bg-[#50667f]/30 text-[#9cb4cc] border border-[#728aa6]/40'
                              }`}
                          >
                            {isFull ? 'PENUH' : 'TERSEDIA'}
                          </span>
                        </div>
                        <span className="font-headline font-black text-[11px] sm:text-sm text-white tabular-nums my-0.5 transition-transform duration-300 ease-out group-hover:scale-105">
                          {slot.time}
                        </span>
                        <span className="font-label text-[8px] sm:text-[10px] text-slate-300 truncate font-semibold">
                          {slot.slotInfo}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: STICKY BOOKING SUMMARY PANEL (5 / 12) */}
            <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
              <div className="metallic-glass relative overflow-hidden rounded-xl sm:rounded-2xl bg-[#1c2432]/95 p-3.5 sm:p-6 lg:p-7 text-white shadow-2xl border border-white/20 backdrop-blur-xl transition-all duration-300 ease-out hover:scale-[1.01] hover:-translate-y-1 hover:border-slate-300/40 hover:shadow-[0_24px_50px_rgba(0,0,0,0.45),0_0_24px_rgba(155,183,212,0.2)]">
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad] to-transparent" />

                <div className="flex items-center justify-between pb-4 border-b border-white/15">
                  <div>
                    <h2 className="font-headline font-black text-lg text-white tracking-wide uppercase">Ringkasan Booking</h2>
                    <p className="font-body text-xs text-slate-300">Konfirmasi detail kunjungan Anda</p>
                  </div>
                </div>

                {/* Specs List */}
                <div className="py-4 space-y-3.5 border-b border-white/10 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 uppercase font-label text-[10px] tracking-wider font-bold">
                      Nama Pelanggan
                    </span>
                    <span className="font-headline font-bold text-white text-sm">{userName}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 uppercase font-label text-[10px] tracking-wider font-bold">
                      Tanggal
                    </span>
                    <span className="font-headline font-semibold text-white">
                      {selectedDateObj.day}, {selectedDateObj.date} {selectedDateObj.month} 2026
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 uppercase font-label text-[10px] tracking-wider font-bold">
                      Sesi Slot Waktu
                    </span>
                    <span className="font-headline font-black text-[#9cb4cc] tabular-nums">
                      {selectedSlot?.time || 'Pilih Slot'}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 uppercase font-label text-[10px] tracking-wider font-bold">
                      Layanan
                    </span>
                    <span className="font-headline font-semibold text-white text-right max-w-[180px] truncate">
                      {selectedService.name}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 uppercase font-label text-[10px] tracking-wider font-bold">
                      Durasi
                    </span>
                    <span className="font-headline text-white font-medium">{selectedService.duration}</span>
                  </div>
                </div>

                {/* Price Calculation */}
                <div className="pt-4 pb-6 space-y-2">
                  <div className="flex justify-between items-baseline">
                    <span className="font-headline font-bold text-xs uppercase tracking-wider text-slate-300">
                      TOTAL PEMBAYARAN
                    </span>
                    <span className="font-headline font-black text-2xl text-[#9cb4cc] tabular-nums">
                      Rp {selectedService.price.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="font-body text-[10px] text-slate-400 italic pt-1">
                    * Pembayaran langsung di kasir studio via Cash atau QRIS.
                  </p>
                </div>

                {/* CTA Submit Button */}
                <button
                  type="button"
                  onClick={handleConfirmBooking}
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 rounded-xl font-headline font-black text-xs uppercase tracking-wider text-neutral-900 bg-white hover:bg-slate-100 hover:shadow-[0_8px_25px_rgba(255,255,255,0.35)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 ease-out shadow-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    'Memproses Reservasi...'
                  ) : (
                    <>
                      <span>Konfirmasi Tiket Booking</span>
                      <span className="material-symbols-outlined text-sm font-bold">arrow_forward</span>
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }
