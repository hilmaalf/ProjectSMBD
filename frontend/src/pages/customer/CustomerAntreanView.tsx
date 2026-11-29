import { useState, useEffect } from 'react';
import { getActiveUser } from '../../utils/authStorage';
import { getStudioQueueClosed, subscribeStudioQueueStatus } from '../../utils/studioStorage';

export default function CustomerAntreanView({
  onOpenTicket,
  onCancelTicket,
}) {
  const activeUser = getActiveUser();
  const userName = activeUser?.fullName || 'Hilma Al';
  const [isQueueClosed, setIsQueueClosed] = useState(getStudioQueueClosed);

  useEffect(() => {
    return subscribeStudioQueueStatus((isClosed) => {
      setIsQueueClosed(isClosed);
    });
  }, []);

  return (
    <div className="w-full max-w-full min-w-0 bg-transparent flex-grow overflow-x-hidden">
      <div className="flex flex-col w-full max-w-full min-w-0">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-8 pb-28 sm:pb-16 min-w-0">
          {/* ================= PAGE TITLE ================= */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 pb-3 sm:pb-4 border-b border-black/10">
            <div className="space-y-1 sm:space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
                LIVE MONITOR
              </span>
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-neutral-900 font-headline">
                REAL-TIME QUEUE
              </h1>
              <p className="font-body text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
                Pantau antrean berjalan dan giliran anda secara real-time.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#18212c]/90 border border-white/15 px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-white shadow-md backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#7b92ad] animate-pulse shadow-[0_0_8px_#7b92ad]" />
              <span>UPDATE OTOMATIS AKTIF</span>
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
                  Penerimaan nomor antrean saat ini <strong>ditutup / ditangguhkan sementara</strong> (studio penuh atau sedang istirahat operasional). Antrean yang sedang berjalan tetap dilayani.
                </span>
              </div>
            </div>
          )}

          {/* ================= TOP HERO BANNER & GREETING ================= */}
          <div className="relative rounded-2xl p-4 sm:p-6 lg:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:scale-[1.01] hover:-translate-y-0.5 hover:border-[#7b92ad]/50 hover:shadow-[0_20px_45px_rgba(0,0,0,0.35),0_0_24px_rgba(123,146,173,0.25)]">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
              <div className="space-y-2 sm:space-y-3 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-[11px] font-black uppercase tracking-wider bg-[#50667f]/30 text-[#9cb4cc] border border-[#728aa6]/40 shadow-sm transition-transform duration-200 hover:scale-105 cursor-default">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7b92ad] animate-ping" />
                    STATUS OPERASIONAL
                  </span>
                </div>
                <div className="space-y-1">
                  <h2 className="font-headline text-xl sm:text-3xl font-black tracking-tight text-white uppercase">
                    Hai, {userName}
                  </h2>
                  <p className="font-body text-xs sm:text-sm leading-relaxed text-slate-300">
                    Selamat datang di Studio Cukur Boyolali. Pantau antrean Anda atau reservasi jadwal cukur baru.
                  </p>
                </div>
              </div>

              {/* Status Studio Box dengan Card Resize & Lift Taktil */}
              <div className="group flex items-center gap-2.5 sm:gap-4 rounded-xl p-2.5 sm:p-4 w-full sm:w-auto self-stretch sm:self-start lg:self-center bg-[#141b25] border border-white/10 shadow-lg transition-all duration-300 ease-out hover:scale-[1.03] hover:-translate-y-1 hover:border-slate-300/40 hover:bg-[#1a2332] hover:shadow-[0_12px_28px_rgba(0,0,0,0.45),0_0_20px_rgba(155,183,212,0.2)] cursor-default">
                <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-[#232d3b] border border-white/10 flex items-center justify-center text-white shadow-sm transition-transform duration-200 group-hover:scale-110 shrink-0">
                  <span className="material-symbols-outlined text-lg sm:text-2xl text-[#9cb4cc] group-hover:text-blue-300 transition-colors">door_front</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-widest font-bold">Status Studio</span>
                  {isQueueClosed ? (
                    <span className="font-headline text-xs sm:text-base font-bold text-rose-300 flex items-center gap-1.5">
                      DITANGGUHKAN&nbsp;<span className="inline-block w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-rose-400 shadow-[0_0_8px_#f43f5e] animate-pulse" />
                    </span>
                  ) : (
                    <span className="font-headline text-xs sm:text-base font-bold text-white flex items-center gap-1.5">
                      BUKA&nbsp;<span className="inline-block w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ================= REALTIME CALLING & MY TICKET (SPLIT VIEW) ================= */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6">
            {/* ACTIVE CHAIR STATUS (7 COLS) */}
            <div className="lg:col-span-7 flex flex-col gap-2.5 sm:gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-xs sm:text-base font-black uppercase tracking-wider text-neutral-900">
                  Sedang Dilayani
                </h2>
              </div>

              {/* Single Card: Sedang Dilayani */}
              <div className="metallic-glass relative rounded-xl sm:rounded-2xl flex flex-col justify-between shadow-xl overflow-hidden group p-3.5 sm:p-6 lg:p-7 bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:scale-[1.01] hover:-translate-y-0.5 hover:border-slate-300/35 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)] h-full">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-4">
                    <span className="text-[9px] sm:text-[11px] font-label font-bold text-[#9cb4cc] tracking-widest uppercase">
                      GILIRAN AKTIF DI STUDIO
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-label font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shadow-sm transition-transform duration-200 group-hover:scale-105 cursor-default">
                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                      ON PROCESS
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-center">
                    {/* Kotak Nomor Antrean dengan Transisi Card Resize & Lift Taktil */}
                    <div className="group/token sm:col-span-5 p-3 sm:p-4 rounded-xl bg-[#141b25] border border-white/10 flex flex-row sm:flex-col items-center sm:items-start justify-between sm:justify-center transition-all duration-300 ease-out hover:scale-[1.03] hover:-translate-y-1 hover:border-slate-300/40 hover:bg-[#1a2332] hover:shadow-[0_12px_24px_rgba(0,0,0,0.4),0_0_16px_rgba(155,183,212,0.2)] cursor-default">
                      <span className="font-label text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-0 sm:mb-1">
                        NOMOR ANTREAN
                      </span>
                      <span className="font-headline font-black tracking-tight text-white tabular-nums text-3xl sm:text-4xl lg:text-5xl group-hover/token:text-blue-300 transition-colors">
                        A-012
                      </span>
                    </div>

                    <div className="sm:col-span-7 space-y-1 sm:space-y-2">
                      <div>
                        <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                          Pelanggan &amp; Layanan
                        </span>
                        <h3 className="font-headline font-bold text-white text-sm sm:text-base">
                          Dimas P.
                        </h3>
                        <p className="text-xs text-slate-300 flex items-center gap-1.5 pt-0.5">
                          <span className="material-symbols-outlined text-[15px] sm:text-[16px] text-[#7b92ad]">content_cut</span>
                          <span>Haircut (Hairwash, Styling)</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 sm:mt-5 pt-2.5 sm:pt-3.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                  <span className="font-label uppercase font-bold tracking-wider text-[9px] sm:text-[11px]">Estimasi Selesai:</span>
                  <span className="font-headline font-bold text-white text-xs sm:text-sm tabular-nums">10.10 WIB</span>
                </div>
              </div>
            </div>

            {/* MY TICKET CARD (5 COLS) */}
            <div className="lg:col-span-5 flex flex-col gap-2.5 sm:gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-xs sm:text-base font-black uppercase tracking-wider text-neutral-900">
                  Tiket Antrean Anda
                </h2>
              </div>

              <div className="metallic-glass relative rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-2xl flex flex-col justify-between overflow-hidden bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:scale-[1.01] hover:-translate-y-0.5 hover:border-slate-300/35 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)]">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[9px] sm:text-[10px] font-label font-bold tracking-widest text-slate-400 uppercase">
                        Nomor Tiket
                      </span>
                      <div className="font-headline text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight tabular-nums flex items-baseline gap-2">
                        A-05
                        <span className="text-[9px] sm:text-[11px] font-label font-black uppercase px-2 sm:px-2.5 py-0.5 rounded-md bg-[#50667f]/35 text-[#c2d4e7] border border-[#728aa6]/40 shadow-sm tracking-wider transition-transform duration-200 hover:scale-105 cursor-default">
                          Anda
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-full font-label text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-sm inline-block bg-[#50667f]/35 text-[#c2d4e7] border border-[#728aa6]/40 transition-all duration-200 hover:scale-105 hover:border-slate-300/40 cursor-default">
                        Menunggu
                      </span>
                      <p className="font-label text-[9px] sm:text-[11px] text-slate-300 font-bold uppercase mt-0.5 sm:mt-1">2 Orang Lagi</p>
                    </div>
                  </div>

                  {/* Ticket Specs Grid (2x2 sesuai screenshot) */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-3 p-2.5 sm:p-4 rounded-lg sm:rounded-xl text-xs bg-[#141b25] border border-white/10 shadow-inner transition-all duration-300 ease-out hover:border-slate-300/40 hover:bg-[#1a2332] hover:shadow-[0_12px_24px_rgba(0,0,0,0.4),0_0_16px_rgba(155,183,212,0.18)] cursor-default">
                    <div>
                      <span className="text-[10px] font-label text-slate-400 font-bold uppercase tracking-wider block">
                        Atas Nama
                      </span>
                      <span className="font-headline font-bold text-white text-sm">{userName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-label text-slate-400 font-bold uppercase tracking-wider block">
                        Layanan
                      </span>
                      <span className="font-headline font-bold text-white text-sm truncate block">Haircut Signature</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-label text-slate-400 font-bold uppercase tracking-wider block">
                        Estimasi Giliran
                      </span>
                      <span className="font-headline font-black text-[#9cb4cc] text-sm tabular-nums">10.15 WIB</span>
                    </div>
                    <div>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="mt-5 pt-4 flex items-center gap-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onOpenTicket}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-neutral-900 font-headline text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md hover:shadow-[0_8px_25px_rgba(255,255,255,0.35)] hover:scale-[1.025] hover:-translate-y-0.5 active:scale-95 flex items-center justify-center cursor-pointer"
                  >
                    <span>Detail E-Tiket</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCancelTicket}
                    className="py-2.5 px-4 rounded-xl bg-[#1c222d] text-[#c99ca2] border border-[#a87178]/30 font-headline text-xs font-semibold uppercase tracking-wider hover:bg-[#2a2025] hover:border-[#bf8188]/50 hover:text-white hover:scale-[1.025] hover:-translate-y-0.5 transition-all duration-200 active:scale-95 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ================= COMPLETE QUEUE MONITOR TABLE ================= */}
          <div className="metallic-glass relative rounded-2xl p-4 sm:p-6 lg:p-7 shadow-2xl overflow-hidden bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:scale-[1.005] hover:border-slate-300/35 hover:shadow-[0_20px_45px_rgba(0,0,0,0.35),0_0_24px_rgba(155,183,212,0.18)]">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div>
                <h2 className="font-headline text-base sm:text-lg font-black uppercase tracking-wider text-white">
                  DAFTAR ANTREAN HARI INI
                </h2>
                <p className="text-xs text-slate-300">Pantauan antrean berjalan di studio</p>
              </div>
              <div className="font-label text-xs uppercase tracking-wider text-slate-300 font-bold px-3 py-1.5 rounded-lg bg-[#141b25] border border-white/10 shadow-sm transition-transform duration-200 hover:scale-105 cursor-default">
                REAL-TIME VIEW
              </div>
            </div>

            {/* Mobile Queue Cards View (< md screens) */}
            <div className="md:hidden space-y-2.5">
              {/* Card 1 */}
              <div className="rounded-xl p-3 bg-[#141b25] border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-headline font-black text-white text-base">A-012</span>
                    <span className="font-headline font-bold text-white text-xs">Dimas P.</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#202937] text-white text-[10px] font-label font-bold uppercase tracking-wider border border-white/15">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    SEDANG DICUKUR
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300 pt-1.5 border-t border-white/5">
                  <span className="truncate pr-2 text-slate-300">Haircut (Hairwash, Styling)</span>
                  <span className="tabular-nums font-bold text-white shrink-0">09.30 WIB</span>
                </div>
              </div>

              {/* Card 2: Tiket Anda Highlight */}
              <div className="rounded-xl p-3 bg-[#485669]/35 border-l-4 border-l-[#7b92ad] border border-white/15 space-y-2 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-headline font-black text-white text-base">A-05</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-label font-black uppercase tracking-wider bg-[#50667f] text-slate-100 border border-[#728aa6]/40">
                      TIKET ANDA
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-[10px] font-black uppercase tracking-wider bg-[#7791ad] text-[#0f1722] border border-[#9bb5d1]/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0f1722] animate-ping" />
                    BERIKUTNYA
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-200 pt-1.5 border-t border-white/10">
                  <span className="font-bold text-white truncate pr-2">{userName} • Haircut Signature</span>
                  <span className="tabular-nums font-black text-white shrink-0">10.15 WIB</span>
                </div>
              </div>

              {/* Card 3 */}
              <div className="rounded-xl p-3 bg-[#141b25] border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-headline font-black text-white text-base">A-014</span>
                    <span className="font-headline font-bold text-white text-xs">Agung S.</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#202937] border border-white/10 text-slate-300 text-[10px] font-label font-bold uppercase tracking-wider">
                    MENUNGGU
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300 pt-1.5 border-t border-white/5">
                  <span className="truncate pr-2 text-slate-300">Smooth Keratin</span>
                  <span className="tabular-nums font-semibold text-white shrink-0">10.45 WIB</span>
                </div>
              </div>

              {/* Card 4 */}
              <div className="rounded-xl p-3 bg-[#141b25] border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-headline font-black text-white text-base">A-015</span>
                    <span className="font-headline font-bold text-white text-xs">Fajar N.</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#202937] border border-white/10 text-slate-300 text-[10px] font-label font-bold uppercase tracking-wider">
                    MENUNGGU
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300 pt-1.5 border-t border-white/5">
                  <span className="truncate pr-2 text-slate-300">Haircut (Hairwash, Styling)</span>
                  <span className="tabular-nums font-semibold text-white shrink-0">11.15 WIB</span>
                </div>
              </div>
            </div>

            {/* Desktop Table View (>= md screens) - Exactly Preserved */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-white/10 bg-[#141b25]/90">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-label font-bold uppercase tracking-wider text-slate-300 bg-[#161e29]/95">
                    <th className="py-3.5 px-4">NO</th>
                    <th className="py-3.5 px-4">NOMOR TIKET</th>
                    <th className="py-3.5 px-4">NAMA PELANGGAN</th>
                    <th className="py-3.5 px-4">LAYANAN</th>
                    <th className="py-3.5 px-4">ESTIMASI / JAM</th>
                    <th className="py-3.5 px-4 text-right">STATUS ANTREAN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs sm:text-sm">
                  {/* Row 1 */}
                  <tr className="transition-all duration-200 hover:bg-white/[0.08] hover:border-l-4 hover:border-l-blue-400 group cursor-default font-medium text-white border-l-2 border-transparent">
                    <td className="py-4 px-4 tabular-nums text-slate-400 font-bold">01</td>
                    <td className="py-4 px-4 font-headline font-black text-white text-base group-hover:text-blue-300 transition-colors">A-012</td>
                    <td className="py-4 px-4 font-headline font-bold text-white">Dimas P.</td>
                    <td className="py-4 px-4 text-slate-300 font-medium">Haircut (Hairwash, Styling)</td>
                    <td className="py-4 px-4 font-semibold tabular-nums text-white">
                      09.30 WIB
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#202937] text-white text-[11px] font-label font-bold uppercase tracking-wider border border-white/15 shadow-sm group-hover:scale-105 transition-transform duration-200">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        SEDANG DICUKUR
                      </span>
                    </td>
                  </tr>

                  {/* Row 2: Active User Ticket Highlighted (Warna Biru Semi Abu Elegan) */}
                  <tr className="bg-[#485669]/35 border-l-4 border-l-[#7b92ad] font-medium text-white transition-all duration-200 hover:bg-[#536378]/40 hover:border-l-blue-400 group cursor-default">
                    <td className="py-4 px-4 tabular-nums font-black text-white">02</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-headline font-black text-white text-base group-hover:text-blue-300 transition-colors">A-05</span>
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-label font-bold uppercase tracking-wider bg-[#50667f] text-slate-100 border border-[#728aa6]/40 shadow-sm transition-transform duration-200 group-hover:scale-105">
                          TIKET ANDA
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="inline-flex items-center gap-1.5 font-headline font-black text-white text-sm">
                        {userName}
                        <span className="material-symbols-outlined text-[16px] text-[#7d99ba] font-bold">
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-bold text-white">Haircut Signature</td>
                    <td className="py-4 px-4 font-black tabular-nums text-white">
                      10.15 WIB <span className="text-xs font-bold text-[#9db2c9]">(Estimasi)</span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-[11px] font-black uppercase tracking-wider bg-[#7791ad] text-[#0f1722] border border-[#9bb5d1]/30 shadow-sm transition-transform duration-200 group-hover:scale-105">
                        <span className="w-2 h-2 rounded-full bg-[#0f1722] animate-ping" />
                        GILIRAN BERIKUTNYA
                      </span>
                    </td>
                  </tr>

                  {/* Row 3 */}
                  <tr className="transition-all duration-200 hover:bg-white/[0.08] hover:border-l-4 hover:border-l-blue-400 group cursor-default font-medium text-white border-l-2 border-transparent">
                    <td className="py-4 px-4 tabular-nums text-slate-400 font-bold">03</td>
                    <td className="py-4 px-4 font-headline font-black text-white text-base group-hover:text-blue-300 transition-colors">A-014</td>
                    <td className="py-4 px-4 font-headline font-bold text-white">Agung S.</td>
                    <td className="py-4 px-4 text-slate-300 font-medium">Smooth Keratin</td>
                    <td className="py-4 px-4 font-semibold tabular-nums text-white">10.45 WIB</td>
                    <td className="py-4 px-4 text-right">
                      <span className="inline-flex items-center px-3 py-1 rounded bg-[#202937] border border-white/10 text-slate-300 text-[11px] font-label font-bold uppercase tracking-wider shadow-sm group-hover:scale-105 transition-transform duration-200">
                        MENUNGGU
                      </span>
                    </td>
                  </tr>

                  {/* Row 4 */}
                  <tr className="transition-all duration-200 hover:bg-white/[0.08] hover:border-l-4 hover:border-l-blue-400 group cursor-default font-medium text-white border-l-2 border-transparent">
                    <td className="py-4 px-4 tabular-nums text-slate-400 font-bold">04</td>
                    <td className="py-4 px-4 font-headline font-black text-white text-base group-hover:text-blue-300 transition-colors">A-015</td>
                    <td className="py-4 px-4 font-headline font-bold text-white">Fajar N.</td>
                    <td className="py-4 px-4 text-slate-300 font-medium">Haircut (Hairwash, Styling)</td>
                    <td className="py-4 px-4 font-semibold tabular-nums text-white">11.15 WIB</td>
                    <td className="py-4 px-4 text-right">
                      <span className="inline-flex items-center px-3 py-1 rounded bg-[#202937] border border-white/10 text-slate-300 text-[11px] font-label font-bold uppercase tracking-wider shadow-sm group-hover:scale-105 transition-transform duration-200">
                        MENUNGGU
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom Notice */}
            <div className="mt-4 pt-3 flex items-center justify-between text-xs text-slate-400">
              <span className="italic">* Daftar antrean sinkron langsung dari studio.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
