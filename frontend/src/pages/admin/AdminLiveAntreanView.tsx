import { useState, useEffect } from 'react';

const INITIAL_QUEUE = [
  { id: 'A-03', name: 'Kevin Wijaya', phone: '0812-2849-0122', service: 'Gentleman Cut + Cold Towel & Styling', time: '10.15 – 10.45 WIB', status: 'active', isCurrent: true },
  { id: 'A-04', name: 'Budi Santoso', phone: '0857-9912-3341', service: 'Messy Perm Styling', time: '10.45 – 11.15 WIB', status: 'waiting' },
  { id: 'A-05', name: 'Reza Mahardika', phone: '0813-8821-4560', service: 'Haircut Standard + Wash', time: '11.15 – 11.45 WIB', status: 'waiting' },
  { id: 'A-06', name: 'Dimas Seto', phone: '0821-3456-7891', service: 'Executive Haircut & Styling', time: '11.45 – 12.15 WIB', status: 'waiting' },
  { id: 'A-07', name: 'Agus Santoso', phone: '0878-1123-9900', service: 'Beard Grooming & Shave', time: '12.15 – 12.35 WIB', status: 'waiting' },
];

export default function AdminLiveAntreanView() {
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [currentServing, setCurrentServing] = useState(INITIAL_QUEUE[0]);
  const [secondsElapsed, setSecondsElapsed] = useState(1104); // 18m 24s
  const [walkInName, setWalkInName] = useState('');
  const [walkInService, setWalkInService] = useState('Gentleman Haircut + Wash (Rp 50.000 - 30m)');
  const [walkInError, setWalkInError] = useState(null);
  const [selectedDetailTicket, setSelectedDetailTicket] = useState(null);
  const [ticketToSkip, setTicketToSkip] = useState(null);
  const [toast, setToast] = useState(null);

  // Live timer for currently cutting
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (totalSec) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const showToast = (title, msg) => {
    setToast({ title, msg });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const handleFinishCurrent = () => {
    if (!currentServing) {
      showToast('Info', 'Tidak ada tamu yang sedang dicukur saat ini.');
      return;
    }
    const finishedName = currentServing.name;
    const remaining = queue.filter((q) => q.id !== currentServing.id);
    
    // Auto advance next if available
    if (remaining.length > 0) {
      const nextPerson = { ...remaining[0], status: 'active', isCurrent: true };
      setCurrentServing(nextPerson);
      setQueue([nextPerson, ...remaining.slice(1)]);
      setSecondsElapsed(0);
      showToast('Selesai Cukur', `${finishedName} selesai. Giliran berikutnya: ${nextPerson.name} (${nextPerson.id})`);
    } else {
      setCurrentServing(null);
      setQueue([]);
      showToast('Antrean Kosong', `Sesi ${finishedName} selesai. Semua antrean telah dilayani.`);
    }
  };

  const handleConfirmSkip = () => {
    if (!ticketToSkip) return;
    const ticketId = ticketToSkip.id;
    const item = queue.find((q) => q.id === ticketId);
    if (item) {
      const updated = queue.filter((q) => q.id !== ticketId);
      // Push skipped customer to end of queue
      setQueue([...updated, item]);
      showToast('Tamu Dilewati', `Tiket ${item.id} (${item.name}) dipindahkan ke akhir antrean.`);
    }
    setTicketToSkip(null);
  };

  const handleAddWalkIn = (e) => {
    e.preventDefault();
    if (!walkInName.trim()) {
      setWalkInError('Nama pelanggan wajib diisi untuk mendaftarkan tamu walk-in.');
      return;
    }
    setWalkInError(null);

    // Generate next ticket number
    const lastNum = queue.length > 0
      ? parseInt(queue[queue.length - 1].id.replace('A-', ''), 10) || 7
      : 7;
    const nextId = `A-${String(lastNum + 1).padStart(2, '0')}`;

    const newTicket = {
      id: nextId,
      name: walkInName.trim(),
      phone: '08' + Math.floor(1000000000 + Math.random() * 9000000000),
      service: walkInService.split(' (')[0],
      time: `12.${String(20 + queue.length * 15).slice(0, 2)} – 12.${String(45 + queue.length * 15).slice(0, 2)} WIB`,
      status: 'waiting',
    };

    setQueue((prev) => [...prev, newTicket]);
    setWalkInName('');
    showToast('Tiket Diterbitkan', `Tiket ${newTicket.id} (${newTicket.name}) berhasil dicetak dan masuk antrean!`);
  };

  // Next ticket calculation
  const nextTicketId = queue.length > 0
    ? `A-${String((parseInt(queue[queue.length - 1].id.replace('A-', ''), 10) || 7) + 1).padStart(2, '0')}`
    : 'A-08';

  return (
    <div className="w-full bg-transparent flex-grow pb-16">
      {/* Toast Notification with Smooth Slide & Glow */}
      {toast && (
        <div className="fixed bottom-6 right-8 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#1c2432]/95 border border-[#a7c9f8]/40 shadow-[0_10px_30px_rgba(0,0,0,0.5),0_0_20px_rgba(167,201,248,0.25)] text-white backdrop-blur-md animate-fadeSlide">
          <span className="material-symbols-outlined text-[#a7c9f8] text-[22px]">notifications_active</span>
          <div>
            <p className="font-headline font-bold text-xs uppercase tracking-wider text-[#a7c9f8]">{toast.title}</p>
            <p className="text-xs text-slate-200">{toast.msg}</p>
          </div>
        </div>
      )}

      <div className="p-6 lg:p-10 space-y-8 max-w-[1440px]">
        {/* Top Header / Context Header (on light metallic background) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-black/10">
          <div>
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              OPERASIONAL &amp; ANTREAN REAL-TIME
            </span>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              LIVE ANTREAN
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-700 max-w-3xl leading-relaxed">
              Monitoring langsung pergerakan kursi potong, pemanggilan nomor tiket pelanggan, dan kendali alur antrean fisik di studio secara real-time.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#18212c]/90 border border-white/15 px-4 py-1.5 text-xs font-semibold tracking-wider text-white shadow-md backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[#7b92ad] animate-pulse shadow-[0_0_8px_#7b92ad]" />
            <span>UPDATE OTOMATIS AKTIF</span>
          </div>
        </div>

        {/* 2 KPI Metric Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Card 1 */}
          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] hover:-translate-y-1 flex flex-col justify-between group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <div>
              <span className="font-headline text-[11px] font-bold uppercase tracking-wider text-[#9cb4cc]">
                TOTAL ANTREAN HARI INI
              </span>
            </div>
            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-headline text-4xl font-black text-white tabular-nums tracking-tight">
                {14 + queue.length}
              </span>
              <span className="text-xs uppercase tracking-wider text-slate-300 font-bold font-headline">
                Tamu Terdaftar
              </span>
            </div>
            <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-300 font-medium">
              <span className="text-[#a7c9f8] font-bold">14 Selesai Potong</span>
              <span className="text-white font-bold">{queue.length} Dalam Antrean</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] hover:-translate-y-1 flex flex-col justify-between group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <div>
              <span className="font-headline text-[11px] font-bold uppercase tracking-wider text-[#9cb4cc]">
                RATA-RATA DURASI PANGKAS
              </span>
            </div>
            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-headline text-4xl font-black text-white tabular-nums tracking-tight">
                28
              </span>
              <span className="text-xs uppercase tracking-wider text-slate-300 font-bold font-headline">
                Menit / Kepala
              </span>
            </div>
            <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs font-medium">
              <span className="text-[#a7c9f8] font-bold">
                Efisiensi Waktu Optimal
              </span>
              <span className="text-[#9cb4cc] text-[11px] font-bold">-4m dr target</span>
            </div>
          </div>
        </div>

        {/* Main Workspace Split Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Main Section (8 Cols) */}
          <div className="xl:col-span-8 flex flex-col gap-6 min-w-0">
            {/* Live Active Stations Status */}
            <div className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-headline text-sm font-black uppercase tracking-wider text-white">
                  ANTREAN DIKERJAKAN
                </h2>
              </div>

              {currentServing ? (
                <div className="group/serving relative overflow-hidden p-5 sm:p-6 rounded-2xl bg-[#131922] border-l-4 border-[#7b92ad] border border-white/10 flex flex-col justify-between shadow-inner transition-all duration-300 ease-out hover:scale-[1.015] hover:-translate-y-1 hover:border-[#a7c9f8]/40 hover:bg-[#161f2b] hover:shadow-[0_16px_35px_rgba(0,0,0,0.45),0_0_20px_rgba(167,201,248,0.18)]">
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none group-hover/serving:via-[#a7c9f8]/40 transition-all" />
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 rounded-full bg-[#232d3b] text-[#a7c9f8] border border-white/15 text-[10px] font-headline font-black uppercase tracking-wider shadow-sm transition-transform duration-200 group-hover/serving:scale-105">
                          SEDANG MEMOTONG
                        </span>
                      </div>
                      <h3 className="font-headline text-2xl sm:text-3xl font-black text-white mt-1">
                        {currentServing.name}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1.5 font-medium">
                        {currentServing.service}
                      </p>
                    </div>

                    <div className="flex md:flex-col items-end justify-between md:justify-start gap-2">
                      <div className="text-right p-2 px-3 rounded-xl bg-white/5 border border-white/5 transition-all duration-200 hover:border-white/15 hover:bg-white/10">
                        <span className="text-[10px] uppercase tracking-wider text-[#9cb4cc] font-headline font-bold block">
                          NOMOR TIKET
                        </span>
                        <span className="font-headline text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight">
                          {currentServing.id}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="flex items-center gap-2.5 p-2 px-3 rounded-xl bg-white/5 border border-white/5 transition-all duration-200 hover:border-white/15 hover:bg-white/10">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a7c9f8] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#a7c9f8] shadow-[0_0_8px_#a7c9f8]"></span>
                        </span>
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-wider text-[#9cb4cc] font-headline font-bold">
                            DURASI BERJALAN
                          </span>
                          <span className="font-headline text-sm font-black text-white tabular-nums">
                            {formatTimer(secondsElapsed)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleFinishCurrent}
                      className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-[0_0_20px_rgba(255,255,255,0.4)] hover:scale-[1.03] active:scale-95 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">check</span>
                      <span>Selesai Cukur</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center rounded-2xl bg-[#131922] border border-white/10 text-slate-400 text-sm font-medium">
                  Tidak ada tamu di stasiun cukur saat ini. Silakan panggil antrean berikutnya.
                </div>
              )}
            </div>

            {/* Queue Control Table */}
            <div className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-headline text-sm font-black uppercase tracking-wider text-white">
                  KONTROL ANTREAN
                </h2>
                <span className="text-xs font-headline font-bold text-[#a7c9f8]">
                  {queue.length} Menunggu di Studio
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="text-[10px] font-headline font-bold uppercase tracking-wider text-[#9cb4cc] border-b border-white/10">
                    <tr>
                      <th className="pb-3 px-3">NO. TIKET</th>
                      <th className="pb-3 px-3">NAMA PELANGGAN</th>
                      <th className="pb-3 px-3">LAYANAN</th>
                      <th className="pb-3 px-3">ESTIMASI / STATUS</th>
                      <th className="pb-3 px-3 text-right">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-white/5">
                    {queue.map((item, idx) => {
                      const isCurrent = currentServing?.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          className={`transition-all duration-150 group/row ${
                            isCurrent
                              ? 'bg-[#274b73]/25 border-l-4 border-[#a7c9f8]'
                              : idx === 1 && currentServing
                              ? 'bg-white/5 border-l-4 border-slate-300'
                              : 'hover:bg-white/10 hover:shadow-inner'
                          }`}
                        >
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-2">
                              <span className={`font-headline font-black text-sm tabular-nums ${isCurrent ? 'text-[#a7c9f8]' : 'text-white'}`}>
                                {item.id}
                              </span>
                              {isCurrent && (
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a7c9f8] opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#a7c9f8] shadow-[0_0_6px_#a7c9f8]"></span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="font-headline font-bold text-white group-hover/row:text-[#a7c9f8] transition-colors">{item.name}</div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="text-slate-300 font-medium text-xs">{item.service}</span>
                          </td>
                          <td className="py-3.5 px-3">
                            {isCurrent ? (
                              <span className="px-2.5 py-1 rounded-full bg-[#a7c9f8] text-slate-900 text-[10px] font-headline font-black uppercase tracking-wider inline-flex items-center shadow-sm">
                                Sedang Dicukur
                              </span>
                            ) : (
                              <span className="text-slate-300 tabular-nums text-xs font-medium">{item.time}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              {isCurrent ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDetailTicket(item)}
                                    className="py-1.5 px-3 rounded-xl bg-[#274b73] hover:bg-[#345f8f] text-[#a7c9f8] hover:text-white font-headline text-[11px] font-bold uppercase tracking-wider transition-all duration-200 inline-flex items-center gap-1 shadow-sm cursor-pointer border border-[#a7c9f8]/40 hover:scale-105 active:scale-95 hover:shadow-[0_0_12px_rgba(167,201,248,0.3)]"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">info</span>
                                    <span>Detail Antrean</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleFinishCurrent}
                                    className="py-1.5 px-3 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline text-[11px] font-black uppercase tracking-wider transition-all duration-200 inline-flex items-center gap-1 shadow-sm hover:scale-105 active:scale-95 cursor-pointer"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">check</span>
                                    <span>Selesai</span>
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDetailTicket(item)}
                                    className="py-1.5 px-3 rounded-xl bg-[#274b73] hover:bg-[#345f8f] text-[#a7c9f8] hover:text-white font-headline text-[11px] font-bold uppercase tracking-wider transition-all duration-200 inline-flex items-center gap-1 shadow-sm cursor-pointer border border-[#a7c9f8]/40 hover:scale-105 active:scale-95 hover:shadow-[0_0_12px_rgba(167,201,248,0.3)]"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">info</span>
                                    <span>Detail Antrean</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTicketToSkip(item)}
                                    className="py-1.5 px-2.5 rounded-xl bg-[#131922] hover:bg-white/10 text-slate-300 hover:text-rose-300 font-headline text-[11px] font-bold uppercase tracking-wider transition-all duration-200 inline-flex items-center gap-1 border border-white/10 cursor-pointer hover:border-rose-500/30 hover:scale-105 active:scale-95"
                                    title="Lewati giliran"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">skip_next</span>
                                    <span>Lewati</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Sidebar Panel: Input Tamu Walk-In (4 Cols) */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
              <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-white/10">
                <div className="w-9 h-9 rounded-xl bg-[#232d3b] border border-white/15 flex items-center justify-center text-[#a7c9f8] shadow-sm group-hover:scale-105 transition-transform duration-200">
                  <span className="material-symbols-outlined text-[19px]">person_add</span>
                </div>
                <h2 className="font-headline text-xs font-black uppercase tracking-wider text-white">
                  INPUT TAMU WALK-IN
                </h2>
              </div>

              <form onSubmit={handleAddWalkIn} className="space-y-4">
                {/* Input Nama */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-headline text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      NAMA PELANGGAN
                    </label>
                  </div>

                  {/* Pesan Error dengan tanda ! merah tepat di atas kotakan input */}
                  {walkInError && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/50 text-rose-300 text-xs font-medium animate-fadeSlide">
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] shrink-0">
                        !
                      </span>
                      <span>{walkInError}</span>
                    </div>
                  )}

                  <input
                    type="text"
                    value={walkInName}
                    onChange={(e) => {
                      setWalkInName(e.target.value);
                      if (walkInError) setWalkInError(null);
                    }}
                    placeholder="Contoh : Maheswara"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-white text-sm placeholder:text-slate-500 border transition-all duration-200 shadow-inner ${
                      walkInError
                        ? 'border-rose-500 ring-2 ring-rose-500/30'
                        : 'border-white/10 focus:outline-none focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)]'
                    }`}
                  />
                </div>

                {/* Pilihan Layanan */}
                <div className="space-y-1.5">
                  <label className="block font-headline text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    PILIHAN TREATMENT
                  </label>
                  <select
                    value={walkInService}
                    onChange={(e) => setWalkInService(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-white text-sm border border-white/10 transition-all duration-200 focus:outline-none focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 shadow-inner cursor-pointer"
                  >
                    <option value="Gentleman Haircut + Wash (Rp 50.000 - 30m)">Gentleman Haircut + Wash (Rp 50.000 - 30m)</option>
                    <option value="Executive Haircut + Cold Towel & Styling (Rp 65.000 - 40m)">Executive Haircut + Cold Towel & Styling (Rp 65.000 - 40m)</option>
                    <option value="Fade Buzz Cut + Razor Lining (Rp 45.000 - 25m)">Fade Buzz Cut + Razor Lining (Rp 45.000 - 25m)</option>
                    <option value="Beard Shave & Hot Towel Clean (Rp 35.000 - 20m)">Beard Shave & Hot Towel Clean (Rp 35.000 - 20m)</option>
                    <option value="Hair Color & Keratin Treatment (Rp 120.000 - 60m)">Hair Color & Keratin Treatment (Rp 120.000 - 60m)</option>
                  </select>
                </div>

                {/* Waktu Masuk */}
                <div className="space-y-1.5">
                  <label className="block font-headline text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    WAKTU
                  </label>
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#131922] text-white text-xs font-headline font-bold flex items-center justify-between border border-white/10 shadow-inner transition-all duration-300 ease-out hover:scale-[1.02] hover:-translate-y-0.5 hover:border-[#a7c9f8]/40 hover:bg-[#18212d] hover:shadow-[0_8px_20px_rgba(0,0,0,0.35),0_0_12px_rgba(167,201,248,0.15)]">
                    <span className="text-slate-400 font-normal text-[11px]">Waktu Masuk</span>
                    <span className="text-[#a7c9f8] tabular-nums font-semibold bg-[#232d3b] border border-white/10 px-2.5 py-0.5 rounded-lg text-xs shadow-xs">
                      {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                    </span>
                  </div>
                </div>

                {/* Estimasi Nomor Tiket Diterbitkan */}
                <div className="group/ticket relative overflow-hidden p-4 rounded-xl bg-[#131922] border border-white/10 flex items-center justify-between shadow-inner transition-all duration-300 ease-out hover:scale-[1.02] hover:-translate-y-0.5 hover:border-[#a7c9f8]/40 hover:bg-[#18212d] hover:shadow-[0_10px_25px_rgba(0,0,0,0.35),0_0_15px_rgba(167,201,248,0.18)]">
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none group-hover/ticket:via-[#a7c9f8]/40 transition-all" />
                  <div>
                    <span className="font-headline text-[10px] uppercase tracking-wider text-[#9cb4cc] font-bold block">
                      NO. TIKET SELANJUTNYA
                    </span>
                    <span className="font-headline text-xl font-black text-white tabular-nums">
                      {nextTicketId}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-headline text-[10px] uppercase tracking-wider text-[#9cb4cc] font-bold block">
                      EST. GILIRAN
                    </span>
                    <span className="font-headline text-xs font-black text-[#a7c9f8] tabular-nums">
                      ~15:10 WIB
                    </span>
                  </div>
                </div>

                {/* CTA Submit */}
                <button
                  type="submit"
                  className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-[0_0_25px_rgba(255,255,255,0.45)] hover:scale-[1.03] active:scale-95 cursor-pointer"
                >
                  <span>MASUKKAN KE ANTREAN</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Pop-up Modal Detail Antrean */}
      {selectedDetailTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeSlide">
          <div className="w-full max-w-lg rounded-2xl bg-[#1c2432] border border-white/20 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#131922] border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#232d3b] border border-white/15 flex items-center justify-center text-[#a7c9f8] shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">badge</span>
                </div>
                <div>
                  <h3 className="font-headline text-sm font-black text-white uppercase tracking-wide">
                    Detail Antrean Pelanggan
                  </h3>
                  <span className="text-[11px] text-[#a7c9f8] font-headline font-bold uppercase">
                    Tiket {selectedDetailTicket.id}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailTicket(null)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-[#131922] border border-white/10 space-y-3 shadow-inner">
                <div className="flex justify-between items-center text-xs pb-2 border-b border-white/5">
                  <span className="text-slate-400 uppercase font-headline font-bold">Nomor Tiket:</span>
                  <span className="font-headline text-white font-black text-base tabular-nums">
                    {selectedDetailTicket.id}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs pb-2 border-b border-white/5">
                  <span className="text-slate-400 uppercase font-headline font-bold">Nama Pelanggan:</span>
                  <span className="font-headline text-white font-bold text-sm">
                    {selectedDetailTicket.name}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs pb-2 border-b border-white/5">
                  <span className="text-slate-400 uppercase font-headline font-bold">Nomor Telepon:</span>
                  <span className="font-headline text-[#a7c9f8] font-bold tabular-nums">
                    {selectedDetailTicket.phone || '0812-3456-7890'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs pb-2 border-b border-white/5">
                  <span className="text-slate-400 uppercase font-headline font-bold">Estimasi Blok Waktu:</span>
                  <span className="font-headline text-white font-semibold tabular-nums">
                    {selectedDetailTicket.time}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 uppercase font-headline font-bold">Layanan Treatment:</span>
                  <span className="font-headline text-slate-200 font-semibold text-right max-w-[240px]">
                    {selectedDetailTicket.service}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#131922] border-t border-white/10 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetailTicket(null)}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline font-black uppercase text-xs shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Modal Konfirmasi Lewati Antrean */}
      {ticketToSkip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeSlide">
          <div className="w-full max-w-lg rounded-2xl bg-[#1c2432] border border-white/20 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#131922] border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">skip_next</span>
                </div>
                <div>
                  <h3 className="font-headline text-sm font-black text-white uppercase tracking-wide">
                    Konfirmasi Lewati Antrean
                  </h3>
                  <span className="text-[11px] text-slate-400 font-headline font-bold uppercase">
                    Pindahkan Tiket ke Urutan Belakang
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTicketToSkip(null)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-300 leading-relaxed font-medium">
                Apakah Anda yakin ingin melewati giliran antrean untuk tamu berikut? Tamu ini akan dipindahkan ke urutan antrean paling akhir.
              </p>

              <div className="p-4 rounded-xl bg-[#131922] border border-white/10 space-y-2 shadow-inner">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 uppercase font-headline font-bold">Nomor Tiket:</span>
                  <span className="font-headline text-[#a7c9f8] font-black text-base tabular-nums">
                    {ticketToSkip.id}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 uppercase font-headline font-bold">Nama Tamu:</span>
                  <span className="font-headline text-white font-bold">{ticketToSkip.name}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 uppercase font-headline font-bold">Layanan:</span>
                  <span className="font-headline text-slate-300">{ticketToSkip.service}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2.5 text-amber-200 text-[11px]">
                <span className="material-symbols-outlined text-[18px] text-amber-400 shrink-0">info</span>
                <span>Pastikan pelanggan memang sedang tidak berada di ruang tunggu saat dipanggil.</span>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#131922] border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setTicketToSkip(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-headline font-bold uppercase text-[11px] cursor-pointer hover:scale-105 active:scale-95 transition-all"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmSkip}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline font-black uppercase text-xs shadow-md transition-all cursor-pointer hover:scale-[1.03] active:scale-95 hover:shadow-[0_0_20px_rgba(255,255,255,0.4)]"
              >
                <span className="material-symbols-outlined text-[16px]">skip_next</span>
                <span>Ya, Lewati Antrean</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
