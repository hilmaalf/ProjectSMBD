import { useState, useEffect } from 'react';
import api from '../../services/api';
import { kategori as defaultKategori } from '../../data/pricelist';

interface CustomerPricelistViewProps {
  onNavigateToBooking?: () => void;
}

export default function CustomerPricelistView({ onNavigateToBooking }: CustomerPricelistViewProps = {}) {
  const [categories, setCategories] = useState(defaultKategori);

  useEffect(() => {
    api.get('/treatments')
      .then((res) => {
        const items = res.data?.data;
        if (Array.isArray(items) && items.length > 0) {
          const grouped = {};
          items.forEach((item) => {
            const nameUpper = (item.nama_treatment || '').toUpperCase();
            let cat = 'OTHER SERVICES';
            if (nameUpper.includes('KERATIN')) {
              cat = 'KERATIN SERVICE';
            } else if (nameUpper.includes('PERM')) {
              cat = 'PERM SERVICE';
            } else if (nameUpper.includes('HAIRCUT') || nameUpper.includes('POTONG') || nameUpper.includes('CUKUR')) {
              cat = 'HAIRCUT';
            }

            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push({
              nama: item.nama_treatment,
              harga: item.harga >= 1000 ? `${Math.round(item.harga / 1000)}K` : `Rp ${item.harga}`,
              durasi: `${item.durasi} menit`,
              deskripsi: item.deskripsi,
            });
          });

          const result = Object.keys(grouped).map((catName) => ({
            nama: catName,
            layanan: grouped[catName],
          }));
          setCategories(result);
        }
      })
      .catch(() => { });
  }, []);

  return (
    <div className="w-full max-w-full min-w-0 bg-transparent flex-grow overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-8 pb-28 sm:pb-16 min-w-0">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 pb-3 sm:pb-4 border-b border-black/10">
          <div className="space-y-1 sm:space-y-1.5">
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              SERVICES &amp; MENU
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              TREATMENT PRICELIST
            </h1>
            <p className="font-body text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Pembayaran cash/QRIS langsung di studio
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#18212c]/90 border border-white/15 px-3 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-white shadow-md backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[#7b92ad] animate-pulse shadow-[0_0_8px_#7b92ad]" />
            <span>PRIVATE ROOM EXPERIENCE</span>
          </div>
        </div>

        {/* 3 Metallic Columns Grid (Matching Screenshot) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
          {categories.map((k) => {
            const isScrollable = k.layanan.length > 2;

            return (
              <div
                key={k.nama}
                className="metallic-glass relative rounded-2xl p-4 sm:p-6 flex flex-col justify-between shadow-2xl transition-all duration-300 ease-out group hover:-translate-y-1.5 hover:scale-[1.01] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.45),0_0_24px_rgba(155,183,212,0.22)] bg-[#1c2432]/95 border border-white/20 overflow-hidden"
              >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent" />
                <div className="space-y-4 sm:space-y-5 flex-grow">
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h2 className="text-sm sm:text-base font-headline font-black uppercase tracking-wider text-white">
                      ■ {k.nama}
                    </h2>
                    <span className="px-2.5 py-0.5 text-[10px] sm:text-[11px] font-label font-bold uppercase tracking-wider rounded-md bg-[#50667f]/30 text-[#9cb4cc] border border-[#7b92ad]/40 shadow-xs">
                      {k.layanan.length} LAYANAN
                    </span>
                  </div>

                  {/* Services list */}
                  <div
                    className={`space-y-2.5 sm:space-y-3 ${isScrollable
                      ? 'max-h-none sm:max-h-[380px] overflow-visible sm:overflow-y-auto pr-0 sm:pr-1.5 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.25)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-black/20 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/25 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/45'
                      : ''
                      }`}
                  >
                    {k.layanan.map((l) => (
                      <div
                        key={l.nama}
                        onClick={onNavigateToBooking}
                        className="group/card relative rounded-xl p-3 sm:p-4 bg-[#141b25] border border-white/10 space-y-1.5 transition-all duration-300 ease-out hover:scale-[1.025] hover:-translate-y-1 hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_12px_28px_rgba(0,0,0,0.45),0_0_20px_rgba(155,183,212,0.22)] active:scale-[0.99] cursor-pointer overflow-hidden"
                      >
                        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#9cb4cc]/50 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-300" />
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-headline font-black text-sm text-white uppercase leading-snug group-hover/card:text-blue-100 transition-colors">
                            {l.nama}
                          </h3>
                          <span className="font-headline font-black text-[#9cb4cc] tabular-nums text-base shrink-0 transition-transform duration-300 ease-out group-hover/card:scale-105 group-hover/card:text-blue-300">
                            {l.harga}
                          </span>
                        </div>
                        <p className="font-body text-xs text-slate-300 leading-relaxed">
                          {l.deskripsi}
                        </p>
                        <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5">
                          <span>Durasi: <strong className="text-white group-hover/card:text-blue-200">{l.durasi}</strong></span>
                          {onNavigateToBooking && (
                            <span className="px-2 py-0.5 rounded-md bg-white/10 group-hover/card:bg-white text-slate-300 group-hover/card:text-neutral-900 text-[9px] font-headline font-bold uppercase tracking-wider transition-all flex items-center gap-1">
                              <span>Pilih</span>
                              <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
