import { getActiveUser } from '../../utils/authStorage';

export default function CustomerTiketSayaView({
  onCancelTicket,
}) {
  const activeUser = getActiveUser();
  const userName = activeUser?.fullName || 'Hilma Al';

  const ticketData = {
    code: 'A-05',
    station: 'LOKET 1',
    category: 'ANTREAN REGULER',
    service: 'Haircut Signature',
    desc: 'Hairwash, Precision Clipper, Styling Matte',
    duration: '35 MENIT',
    complimentary: 'Cold Towel & Tonic Boost',
    complimentaryDesc: 'Perawatan penyegar kepala setelah cukur',
    date: 'Rabu, 26 Okt 2026',
    time: '10.15 WIB',
    slotWindow: '10.15 – 11.00 WIB',
    price: 'Rp 45.000',
    waitingInfo: '2 orang mendahului Anda',
    estimatedDuration: '35-45 Menit',
  };

  const handleHubungiCS = () => {
    window.open('https://wa.me/6281234567890?text=Halo%20Studio%20Cukur,%20saya%20ingin%20menanyakan%20tiket%20A-05', '_blank');
  };

  return (
    <div className="w-full max-w-full min-w-0 bg-transparent flex-grow overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-8 pb-28 sm:pb-16 min-w-0">
        {/* ================= PAGE HEADER (METALLIC THEME) ================= */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 pb-3 sm:pb-4 border-b border-black/10">
          <div className="space-y-1 sm:space-y-1.5">
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              E-TIKET &amp; RESERVASI
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              MY TICKET
            </h1>
            <p className="font-body text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Pantau status tiket antrean aktif Anda secara real-time.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#18212c]/90 border border-white/15 px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-white shadow-md backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[#7b92ad] animate-pulse shadow-[0_0_8px_#7b92ad]" />
            <span>TIKET AKTIF</span>
          </div>
        </div>

        {/* ================= TWO-COLUMN TICKET PASS LAYOUT (MATCHING SCREENSHOT) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-start">
          {/* ================= LEFT COLUMN: CHAIR PASS & CANCEL BUTTON ================= */}
          <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4">
            {/* Main Reservation Card */}
            <div className="metallic-glass group relative rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)]">
              {/* Metallic Top Shimmer Accent */}
              <div className="h-1 w-full bg-gradient-to-r from-[#7b92ad] via-white to-[#7b92ad]" />

              <div className="p-3.5 sm:p-6 lg:p-7 space-y-3.5 sm:space-y-6">
                {/* Top Bar: Brand & Slot Status */}
                <div className="flex items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#141b25] border border-white/10 flex items-center justify-center text-white font-headline font-black text-xs sm:text-sm shadow-inner transition-transform duration-300 group-hover:scale-105">
                      SC
                    </div>
                    <div>
                      <h2 className="font-headline font-black text-xs sm:text-sm text-white tracking-wider uppercase">
                        STUDIO CUKUR BOYOLALI
                      </h2>
                      <p className="font-label text-[8px] sm:text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
                        CHAIR RESERVATION PASS
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-label font-bold uppercase tracking-wider bg-[#50667f]/30 text-[#9cb4cc] border border-[#7b92ad]/40 shadow-sm transition-transform duration-300 group-hover:scale-105">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7b92ad] animate-pulse" />
                    SLOT TERKONFIRMASI
                  </span>
                </div>

                {/* Inner Ticket Card Frame */}
                <div className="rounded-xl sm:rounded-2xl p-3 sm:p-5 lg:p-6 bg-[#141b25] border border-white/10 shadow-inner space-y-3 sm:space-y-5 transition-all duration-300 ease-out hover:border-slate-300/30 hover:bg-[#161f2c]">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-center">
                    {/* Ticket Number */}
                    <div className="sm:col-span-5 flex flex-row sm:flex-col items-center sm:items-start justify-between sm:justify-center">
                      <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-0 sm:mb-1">
                        NOMOR TIKET ANDA
                      </span>
                      <div className="flex items-baseline">
                        <span className="font-headline font-black text-3xl sm:text-5xl lg:text-6xl text-white tabular-nums tracking-tighter leading-none inline-block transition-transform duration-300 group-hover:scale-105 group-hover:text-blue-100">
                          {ticketData.code}
                        </span>
                      </div>
                    </div>

                    {/* Guest Details Grid */}
                    <div className="sm:col-span-7 grid grid-cols-1 gap-2 sm:gap-3.5 text-xs pt-2.5 sm:pt-0 sm:border-l sm:border-white/10 sm:pl-6 border-t sm:border-t-0 border-white/10">
                      <div>
                        <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                          NAMA PEMESAN
                        </span>
                        <h3 className="font-headline font-bold text-white text-xs sm:text-base">
                          {userName}
                        </h3>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-1 border-t border-white/5">
                        <div>
                          <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                            TANGGAL KUNJUNGAN
                          </span>
                          <span className="font-headline font-semibold text-white text-[11px] sm:text-xs">
                            {ticketData.date}
                          </span>
                        </div>
                        <div>
                          <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                            ESTIMASI MULAI
                          </span>
                          <span className="font-headline font-black text-[#9cb4cc] text-[11px] sm:text-xs tabular-nums">
                            {ticketData.time}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status & Estimated Duration Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pt-1">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#141b25] border border-white/10 text-xs font-label text-slate-200">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#7b92ad] animate-ping" />
                    <span className="font-bold uppercase tracking-wider text-white text-[10px] sm:text-xs">MENUNGGU GILIRAN</span>
                    <span className="text-slate-400 font-medium text-[10px] sm:text-xs">({ticketData.waitingInfo})</span>
                  </div>

                  <div className="text-[11px] sm:text-xs font-body text-slate-300">
                    <span>Durasi estimasi: <strong className="text-white font-bold">{ticketData.estimatedDuration}</strong></span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Button: Batalkan Booking (Soft Muted Rose-Slate Styling) */}
            <div>
              <button
                type="button"
                onClick={onCancelTicket}
                className="w-full sm:w-auto px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#1d232e] hover:bg-[#282126] border border-[#a87f87]/40 text-[#d4a8ad] hover:text-white font-headline text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-sm hover:scale-[1.03] active:scale-95 flex items-center justify-center cursor-pointer"
              >
                <span>BATALKAN BOOKING</span>
              </button>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: RINCIAN BIAYA & PANDUAN STUDIO ================= */}
          <div className="lg:col-span-5 flex flex-col gap-3 sm:gap-6">
            {/* Card 1: RINCIAN BIAYA (Matching Screenshot) */}
            <div className="metallic-glass group relative rounded-xl sm:rounded-2xl p-3.5 sm:p-6 lg:p-7 space-y-3 sm:space-y-5 shadow-xl backdrop-blur-md bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)] overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#9cb4cc] text-[18px] sm:text-[20px] transition-transform duration-300 group-hover:scale-110">
                    receipt_long
                  </span>
                  <h2 className="font-headline font-black text-xs sm:text-sm text-white uppercase tracking-wider">
                    RINCIAN
                  </h2>
                </div>
                <span className="font-label text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                  ESTIMASI TOTAL
                </span>
              </div>

              <div className="space-y-3.5 sm:space-y-4">
                  {/* Service 1 */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="font-headline font-bold text-sm text-white group-hover:text-blue-100 transition-colors">
                        {ticketData.service}
                      </h3>
                      <p className="text-xs text-slate-300 font-body">
                        {ticketData.desc}
                      </p>
                      <span className="inline-block font-label text-[10px] text-[#9cb4cc] font-bold tracking-wide uppercase px-2 py-0.5 rounded bg-[#141b25] border border-[#7b92ad]/30">
                        {ticketData.duration}
                      </span>
                    </div>
                    <span className="font-headline font-black text-sm text-[#9cb4cc] tabular-nums shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:text-blue-300">
                      {ticketData.price}
                    </span>
                  </div>

                  {/* Slot Waktu Inset Box */}
                  <div className="p-3 rounded-xl bg-[#141b25] border border-white/10 flex items-center justify-between text-xs transition-all duration-200 hover:border-slate-300/30 hover:bg-[#18212c]">
                    <span className="font-label text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      SLOT WAKTU
                    </span>
                    <span className="font-headline font-black text-white tabular-nums">
                      {ticketData.slotWindow}
                    </span>
                  </div>
                </div>

                {/* Total Kasir */}
                <div className="pt-4 border-t border-white/10 space-y-1">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="font-label text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        TOTAL PEMBAYARAN
                      </p>
                      <p className="font-body text-[11px] text-slate-300">
                        Bayar di meja studio setelah selesai.
                      </p>
                    </div>
                    <span className="font-headline font-black text-2xl text-white tabular-nums block transition-transform duration-300 group-hover:scale-105 group-hover:text-blue-100">
                      {ticketData.price}
                    </span>
                  </div>

                  {/* Info Callout */}
                  <div className="mt-2.5 sm:mt-3 p-2.5 sm:p-3 rounded-lg sm:rounded-xl bg-[#141b25] border border-white/10 flex items-start gap-2 sm:gap-2.5 text-[10px] sm:text-[11px] text-slate-300 leading-relaxed transition-all duration-200 hover:border-slate-300/30 hover:bg-[#18212c]">
                    <span className="material-symbols-outlined text-sm text-[#9cb4cc] shrink-0 mt-0.5">info</span>
                    <span>
                      Menerima pembayaran langsung: <strong className="text-white">Tunai atau QRIS </strong> di kasir.
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: PANDUAN & KEBIJAKAN STUDIO (Matching Screenshot) */}
              <div className="metallic-glass group relative rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-2.5 sm:space-y-4 shadow-xl backdrop-blur-md bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.4),0_0_24px_rgba(155,183,212,0.2)] overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                  <span className="material-symbols-outlined text-[#9cb4cc] text-[18px] transition-transform duration-300 group-hover:scale-110">
                    verified_user
                  </span>
                  <h3 className="font-headline font-black text-xs uppercase tracking-wider text-white">
                    PANDUAN &amp; KEBIJAKAN STUDIO
                  </h3>
                </div>

                <ul className="space-y-3.5 text-xs text-slate-300 font-body">
                  <li className="flex items-start gap-2">
                    <span className="text-[#9cb4cc] font-bold select-none">•</span>
                    <span>
                      <strong className="text-white">Ketepatan Waktu:</strong> Harap tiba 5–10 menit sebelum jam reservasi Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#9cb4cc] font-bold select-none">•</span>
                    <span>
                      <strong className="text-white">Status Antrean Terhubung:</strong> Nomor pada halaman ini tersinkronisasi di studio.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#9cb4cc] font-bold select-none">•</span>
                    <span>
                      <strong className="text-white">Pembatalan Bebas:</strong> Batal gratis kapan saja minimal 20 menit sebelum waktu kedatangan.
                    </span>
                  </li>
                </ul>

                {/* Contact CS WA Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleHubungiCS}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#141b25] hover:bg-[#202937] border border-white/15 hover:border-[#7b92ad]/50 text-white font-headline text-xs font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-base text-emerald-400">chat</span>
                    <span>HUBUNGI CS WA</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
