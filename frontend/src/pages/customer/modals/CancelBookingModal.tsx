import { useState } from 'react';

export default function CancelBookingModal({
  isOpen,
  onClose,
  onConfirm,
  ticketCode = 'A-05',
  ticketTime = '10.15 WIB',
}) {
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      if (onConfirm) onConfirm();
      onClose();
    }, 1000);
  };

  const handleClose = () => {
    if (isProcessing) return;
    setIsProcessing(false);
    onClose();
  };

  const formattedTime = ticketTime.toLowerCase().includes('wib')
    ? ticketTime
    : `${ticketTime} WIB`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md transition-opacity duration-300"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-[420px] max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#1c2432]/98 border border-white/20 shadow-2xl p-5 sm:p-7 flex flex-col items-center text-center animate-scaleUp"
        style={{
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button (X) */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-1 cursor-pointer"
          aria-label="Tutup Dialog"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Warning Icon Badge (Soft & Muted) */}
        <div className="w-14 h-14 rounded-2xl bg-[#2b1f23] border border-[#a87f87]/40 flex items-center justify-center mb-4 text-[#d6a5ab] shadow-md">
          <span className="material-symbols-outlined text-[28px]">warning</span>
        </div>

        {/* Main Headline */}
        <h2 className="font-headline font-black text-lg sm:text-xl text-white uppercase tracking-tight">
          BATALKAN BOOKING INI?
        </h2>

        {/* Subtitle Description */}
        <p className="font-body text-xs sm:text-[13px] text-slate-300 mt-2.5 leading-relaxed max-w-[340px]">
          Nomor antrean <strong className="text-white font-bold">{ticketCode}</strong> pada <strong className="text-white font-bold">{formattedTime}</strong> akan dialihkan ke pelanggan lain yang sedang menunggu.
        </p>

        {/* Inset Notice Box */}
        <div className="w-full mt-4 bg-[#141b25] border border-white/10 rounded-xl p-3.5 text-left">
          <p className="font-body text-[11px] sm:text-xs text-slate-300 leading-relaxed">
            Slot yang dibatalkan tidak dapat dikembalikan. Anda perlu booking kembali untuk menjadwalkan ulang antrean.
          </p>
        </div>

        {/* Action Buttons Row */}
        <div className="w-full mt-6 grid grid-cols-2 gap-3 font-headline">
          <button
            type="button"
            onClick={handleClose}
            disabled={isProcessing}
            className="w-full py-2.5 px-4 rounded-xl bg-[#232d3b] hover:bg-[#2f3d50] text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer active:scale-95"
          >
            KEMBALI
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isProcessing}
            className="w-full py-2.5 px-4 rounded-xl bg-[#7a3e47] hover:bg-[#8f4954] border border-[#a8606a]/40 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95"
          >
            {isProcessing ? 'MEMBATALKAN...' : 'YA, BATALKAN'}
          </button>
        </div>
      </div>
    </div>
  );
}

export { CancelBookingModal };
