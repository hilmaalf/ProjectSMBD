import { useState } from 'react';

const HISTORY_DATA = [
  {
    id: 'A-014',
    ticketCode: 'TIKET #A-014',
    date: 'Rabu, 26 Oktober 2026',
    time: '10.15 WIB',
    status: 'SELESAI',
    statusColor: 'emerald',
    service: 'Haircut (Hairwash, Styling) + Hair Tonic Treatment',
    duration: '35 Menit',
    chair: 'Station 1',
    price: 45000,
    canViewTicket: true,
  },
  {
    id: 'A-008',
    ticketCode: 'TIKET #A-008',
    date: 'Sabtu, 14 Oktober 2026',
    time: '11.00 WIB',
    status: 'SELESAI',
    statusColor: 'emerald',
    service: 'Haircut Only (Blow and Dry, Styling)',
    duration: '25 Menit',
    chair: 'Station 2',
    price: 35000,
    canViewTicket: true,
  },
  {
    id: 'A-003',
    ticketCode: 'TIKET #A-003',
    date: 'Minggu, 01 Oktober 2026',
    time: '09.30 WIB',
    status: 'DIBATALKAN',
    statusColor: 'red',
    service: 'Messy Perm Top Start + Haircut Signature',
    duration: '120 Menit',
    chair: 'Station 1',
    price: 0,
    note: 'Booking dibatalkan oleh pengguna.',
    canViewTicket: false,
  },
  {
    id: 'A-001',
    ticketCode: 'TIKET #A-001',
    date: 'Jumat, 20 September 2026',
    time: '10.00 WIB',
    status: 'SELESAI',
    statusColor: 'emerald',
    service: 'Smooth Keratin Long Hair Care',
    duration: '180 Menit',
    chair: 'Station 1',
    price: 255000,
    canViewTicket: true,
  },
  {
    id: 'A-098',
    ticketCode: 'TIKET #A-098',
    date: 'Selasa, 08 September 2026',
    time: '13.00 WIB',
    status: 'SELESAI',
    statusColor: 'emerald',
    service: 'Rootlift Volume Perm & Haircut Signature',
    duration: '60 Menit',
    chair: 'Station 2',
    price: 135000,
    canViewTicket: true,
  },
];

const ITEMS_PER_PAGE = 3;

export default function CustomerRiwayatView({
  onOpenTicket,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(HISTORY_DATA.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedHistory = HISTORY_DATA.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="w-full max-w-full min-w-0 bg-transparent flex-grow overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-8 pb-28 sm:pb-16 min-w-0">
        {/* Top Header (On Light Metallic Background) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 pb-3 sm:pb-4 border-b border-black/10">
          <div className="space-y-1 sm:space-y-1.5">
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              LOG &amp; AKTIVITAS SELESAI
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              MY HISTORY
            </h1>
            <p className="font-body text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Catatan riwayat treatment dan pemesanan produk Anda di Studio Cukur.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#18212c]/90 border border-white/15 px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-white shadow-md backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
            <span>SYNCHRONIZED</span>
          </div>
        </div>

        {/* Metric / Summary Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-6">
          {/* Metric 1 */}
          <div className="metallic-glass rounded-xl sm:rounded-2xl p-3.5 sm:p-6 relative overflow-hidden group transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)] bg-[#1c2432]/95 border border-white/20 shadow-xl">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent" />
            <div className="absolute -right-4 -bottom-4 text-white/5 select-none pointer-events-none transition-transform duration-300 group-hover:scale-110">
              <span className="material-symbols-outlined text-7xl sm:text-8xl">content_cut</span>
            </div>
            <div className="mb-1.5 sm:mb-3">
              <span className="font-label text-[11px] sm:text-xs uppercase font-bold tracking-wider text-slate-300">
                Total Kunjungan Treatment
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="font-headline text-2xl sm:text-4xl font-black text-white tracking-tight inline-block transition-transform duration-300 group-hover:scale-105 group-hover:text-blue-100">8</span>
              <span className="font-label text-[11px] sm:text-sm uppercase text-slate-400 font-bold">
                Kali Layanan
              </span>
            </div>
            <div className="font-body text-[11px] sm:text-xs text-slate-400 flex items-center pt-2 sm:pt-3 border-t border-white/10">
              <span>
                Kunjungan Terakhir: <strong className="text-white">26 Okt 2026</strong>
              </span>
            </div>
          </div>

          {/* Metric 2 */}
          <div className="metallic-glass rounded-xl sm:rounded-2xl p-3.5 sm:p-6 relative overflow-hidden group transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)] bg-[#1c2432]/95 border border-white/20 shadow-xl">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent" />
            <div className="absolute -right-4 -bottom-4 text-white/5 select-none pointer-events-none transition-transform duration-300 group-hover:scale-110">
              <span className="material-symbols-outlined text-7xl sm:text-8xl">payments</span>
            </div>
            <div className="mb-1.5 sm:mb-3">
              <span className="font-label text-[11px] sm:text-xs uppercase font-bold tracking-wider text-slate-300">
                Total Pembayaran
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="font-headline text-xl sm:text-4xl font-black text-white tracking-tight tabular-nums inline-block transition-transform duration-300 group-hover:scale-105 group-hover:text-blue-100">
                Rp 495.000
              </span>
            </div>
            <div className="font-body text-[11px] sm:text-xs text-slate-400 flex items-center pt-2 sm:pt-3 border-t border-white/10">
              <span>
                Status Kasir: <strong className="text-emerald-400">Lunas</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Main History Stream */}
        <div className="flex flex-col gap-3 sm:gap-5">
          {paginatedHistory.map((item) => {
            const isCancelled = item.status === 'DIBATALKAN';

            return (
              <article
                key={item.id}
                className={`metallic-glass group relative rounded-xl sm:rounded-2xl p-3.5 sm:p-6 transition-all duration-300 ease-out shadow-xl overflow-hidden ${isCancelled
                    ? 'opacity-80 hover:opacity-100 hover:scale-[1.005] bg-[#1c2432]/80 border border-white/10'
                    : 'hover:-translate-y-1 hover:scale-[1.01] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(123,146,173,0.2)] bg-[#1c2432]/95 border border-white/20'
                  }`}
              >
                {!isCancelled && (
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                )}

                <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-2.5 sm:pb-4 mb-2.5 sm:mb-5 border-b border-white/10 gap-2 sm:gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center bg-[#141b25] px-3 py-1.5 rounded-lg text-xs font-label uppercase font-bold text-white border border-white/10">
                        <span className="tracking-widest font-black">{item.ticketCode}</span>
                      </div>
                      <span className="text-slate-500 hidden sm:inline">•</span>
                      <div className="flex items-center gap-1.5 text-xs font-body text-slate-300">
                        <span className="text-white font-medium">{item.date}</span>
                        <span className="text-slate-500">|</span>
                        <span className="text-[#9cb4cc] font-bold tabular-nums">{item.time}</span>
                      </div>
                    </div>

                    <div>
                      {isCancelled ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-label uppercase font-bold tracking-wider bg-red-500/20 text-red-300 border border-red-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                          DIBATALKAN
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-label uppercase font-bold tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          SELESAI
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-6 flex flex-col gap-2">
                      <h3
                        className={`font-headline text-lg font-black leading-tight transition-colors ${isCancelled
                            ? 'text-slate-400 line-through'
                            : 'text-white group-hover:text-blue-100'
                          }`}
                      >
                        {item.service}
                      </h3>
                      {item.note && (
                        <p className="text-xs text-slate-400">
                          {item.note}
                        </p>
                      )}
                      {!isCancelled && (
                        <div className="flex flex-wrap items-center gap-4 mt-1">
                          <div className="flex items-center gap-1.5 text-xs font-body text-slate-300">
                            <span className="material-symbols-outlined text-sm text-[#9cb4cc]">timer</span>
                            <span>Durasi: <strong className="text-white">{item.duration}</strong></span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-6 flex flex-row items-center justify-between lg:justify-end gap-3 sm:gap-4 pt-3 sm:pt-4 lg:pt-0 border-t lg:border-t-0 border-white/10 w-full">
                      <div className="flex flex-col lg:text-right">
                        <span className="font-label text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                          Total Pembayaran
                        </span>
                        <span
                          className={`font-headline text-lg sm:text-2xl font-black tracking-tight tabular-nums block transition-transform duration-300 ${isCancelled
                              ? 'text-slate-500'
                              : 'text-[#9cb4cc] group-hover:scale-105 group-hover:text-blue-300'
                            }`}
                        >
                          Rp {item.price.toLocaleString('id-ID')}
                        </span>
                      </div>
                      {item.canViewTicket && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenTicket(item.id)}
                            className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-white hover:bg-slate-100 text-neutral-900 font-headline text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center shadow-md hover:scale-[1.03] active:scale-95 cursor-pointer"
                          >
                            <span>Detail Tiket</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pt-4 sm:pt-6 mt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-black/10">
                <span className="font-body text-xs text-slate-600 font-medium">
                  Menampilkan <strong className="text-neutral-900 font-bold">{startIndex + 1}</strong> –{' '}
                  <strong className="text-neutral-900 font-bold">
                    {Math.min(startIndex + ITEMS_PER_PAGE, HISTORY_DATA.length)}
                  </strong>{' '}
                  dari <strong className="text-neutral-900 font-bold">{HISTORY_DATA.length}</strong> riwayat layanan
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((p) => Math.max(p - 1, 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={safeCurrentPage === 1}
                    className="px-3.5 py-2 rounded-xl bg-[#18212c]/90 border border-white/15 text-slate-300 hover:text-white hover:border-slate-300/40 text-xs font-headline font-bold flex items-center gap-1.5 transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                    aria-label="Halaman sebelumnya"
                  >
                    <span className="material-symbols-outlined text-sm">arrow_back</span>
                    <span className="hidden sm:inline">Prev</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => {
                          setCurrentPage(page);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-9 h-9 rounded-xl text-xs font-headline font-bold transition-all duration-200 cursor-pointer flex items-center justify-center ${safeCurrentPage === page
                            ? 'bg-white text-neutral-900 shadow-md font-black'
                            : 'bg-[#18212c]/90 border border-white/15 text-slate-300 hover:text-white hover:border-slate-300/40 active:scale-95'
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((p) => Math.min(p + 1, totalPages));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={safeCurrentPage === totalPages}
                    className="px-3.5 py-2 rounded-xl bg-[#18212c]/90 border border-white/15 text-slate-300 hover:text-white hover:border-slate-300/40 text-xs font-headline font-bold flex items-center gap-1.5 transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                    aria-label="Halaman berikutnya"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
