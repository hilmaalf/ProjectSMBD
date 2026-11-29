import { useState } from 'react';

const PRODUCTS = [
  {
    id: 'pomade',
    name: 'Matte Clay Pomade Studio Cukur',
    category: 'styling',
    categoryLabel: 'STYLING HAIRCUT',
    stock: 0,
    specs: 'High Hold • Matte Finish • Water-Soluble',
    desc: 'Cocok untuk: Pasca Haircut Signature & Styling harian natural tanpa kilap berlebih.',
    price: 85000,
  },
  {
    id: 'keratin-serum',
    name: 'Keratin Damage Defense Serum',
    category: 'care',
    categoryLabel: 'HAIR CARE',
    stock: 0,
    specs: 'Deep Repair • Anti-Frizz • Heat Protectant',
    desc: 'Cocok untuk: Pasca Keratin Treatment & Perming agar helai rambut halus berkilau.',
    price: 120000,
  },
  {
    id: 'hair-tonic',
    name: 'Hair Tonic Ginseng Root Booster',
    category: 'care',
    categoryLabel: 'HAIR CARE',
    stock: 0,
    specs: 'Cooling Sensation • Hair Growth • Anti-Dandruff',
    desc: 'Cocok untuk: Menutrisi kulit kepala, merangsang folikel akar rambut, dan cegah rontok.',
    price: 55000,
  },
  {
    id: 'carbon-comb',
    name: 'Premium Carbon Anti-Static Comb',
    category: 'tools',
    categoryLabel: 'TOOLS',
    stock: 0,
    specs: 'Heat Resistant • Ultra Durable • Seamless Teeth',
    desc: 'Cocok untuk: Sisir styling presisi capster tahan panas, tidak merusak kutikula rambut.',
    price: 35000,
  },
  {
    id: 'beard-oil',
    name: 'Beard & Mustache Conditioning Oil',
    category: 'care',
    categoryLabel: 'HAIR CARE',
    stock: 0,
    specs: 'Softening • Argan & Jojoba • Sandalwood',
    desc: 'Cocok untuk: Melembutkan jenggot, kumis, dan menjaga kelembapan kulit wajah pria.',
    price: 75000,
  },
  {
    id: 'texture-spray',
    name: 'Sea Salt Texture Volume Spray',
    category: 'styling',
    categoryLabel: 'STYLING HAIRCUT',
    stock: 0,
    specs: 'Natural Wave • Matte Texture • Light Hold',
    desc: 'Cocok untuk: Memberikan tekstur dan volume rambut ikal natural pasca haircut.',
    price: 95000,
  },
  {
    id: 'barber-shears',
    name: 'Professional Barber Shears 6.0"',
    category: 'tools',
    categoryLabel: 'TOOLS',
    stock: 0,
    specs: 'Japanese Steel • Convex Blade • Ergonomic Grip',
    desc: 'Cocok untuk: Gunting potong presisi standar salon & barbershop profesional.',
    price: 185000,
  },
  {
    id: 'hair-powder',
    name: 'Styling Texture Powder Dust',
    category: 'styling',
    categoryLabel: 'STYLING HAIRCUT',
    stock: 0,
    specs: 'Instant Volume • Matte Finish • Oil Absorbing',
    desc: 'Cocok untuk: Memberikan efek rambut tebal instan dan bervolume tanpa rasa lengket.',
    price: 65000,
  },
  {
    id: 'scalp-scrub',
    name: 'Exfoliating Scalp Detox Scrub',
    category: 'care',
    categoryLabel: 'HAIR CARE',
    stock: 0,
    specs: 'Deep Cleansing • Peppermint • Scalp Refresh',
    desc: 'Cocok untuk: Membersihkan ketombe dan sisa residu pomade/produk styling pada kulit kepala.',
    price: 80000,
  },
];

const ITEMS_PER_PAGE = 6;

export default function CustomerShopView() {
  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [orderToast, setOrderToast] = useState(null);
  const [errorToast, setErrorToast] = useState(null);

  const filteredProducts =
    filter === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.category === filter);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  const handleOrder = (product) => {
    if (product.stock <= 0) {
      setErrorToast({
        name: product.name,
        message: `Stok produk "${product.name}" saat ini habis (0). Pesanan tidak dapat diproses.`,
      });
      setTimeout(() => {
        setErrorToast(null);
      }, 4000);
      return;
    }

    setOrderToast(product.name);
    setTimeout(() => {
      setOrderToast(null);
    }, 3500);
  };

  return (
    <div className="w-full max-w-full min-w-0 bg-transparent flex-grow overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-8 pb-28 sm:pb-16 min-w-0">
        {/* Error Toast Notification (Stok Habis - Soft & Metallic) */}
        {errorToast && (
          <div className="fixed top-24 right-4 z-50 max-w-md p-4 rounded-2xl bg-[#1d232e]/98 border border-[#a87f87]/40 shadow-[0_20px_45px_rgba(0,0,0,0.5),0_0_20px_rgba(168,127,135,0.15)] animate-fadeSlide flex items-start gap-3 backdrop-blur-md">
            <span className="material-symbols-outlined text-[#d6a5ab] text-2xl shrink-0 mt-0.5">info</span>
            <div className="space-y-0.5">
              <p className="font-headline font-black text-xs text-white uppercase tracking-wider">
                Produk Tidak Tersedia
              </p>
              <p className="font-body text-xs text-slate-300 leading-relaxed">
                {errorToast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setErrorToast(null)}
              className="text-slate-400 hover:text-white ml-auto cursor-pointer p-0.5"
              aria-label="Tutup notifikasi"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        )}

        {/* Success Toast Notification */}
        {orderToast && (
          <div className="fixed top-24 right-4 z-50 max-w-md p-4 rounded-2xl bg-[#18212c] border border-[#7b92ad]/40 shadow-2xl animate-fadeSlide flex items-center gap-3">
            <span className="material-symbols-outlined text-[#9cb4cc] text-2xl">check_circle</span>
            <div>
              <p className="font-headline font-black text-xs text-white uppercase tracking-wider">
                Pesanan Ditambahkan!
              </p>
              <p className="font-body text-xs text-slate-300">
                <span className="text-[#9cb4cc] font-semibold">{orderToast}</span> berhasil dipesan. Bayar langsung saat ke studio.
              </p>
            </div>
          </div>
        )}

        {/* PAGE HEADER (ON LIGHT METALLIC BACKGROUND) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 pb-3 sm:pb-4 border-b border-black/10">
          <div className="space-y-1 sm:space-y-1.5">
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              OFFICIAL PRODUCTS
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              SHOP PRODUCTS
            </h1>
            <p className="font-body text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Pesan produk perawatan rambut &amp; styling resmi Studio Cukur. Pembayaran cash/QRIS langsung di studio.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-xl bg-[#18212c]/90 border border-white/15 self-start sm:self-auto overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0 shadow-md backdrop-blur-sm">
            <button
              type="button"
              onClick={() => handleFilterChange('all')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${filter === 'all'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('styling')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${filter === 'styling'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
            >
              Styling
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('care')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${filter === 'care'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
            >
              Hair Care
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('tools')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${filter === 'tools'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
            >
              Tools
            </button>
          </div>
        </div>

        {/* MAIN PRODUCT CATALOG GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
          {paginatedProducts.map((p) => (
            <article
              key={p.id}
              className="metallic-glass group relative flex flex-col justify-between rounded-xl sm:rounded-2xl shadow-2xl transition-all duration-300 ease-out p-3.5 sm:p-6 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-slate-300/40 hover:bg-[#1c2635] hover:shadow-[0_24px_50px_rgba(0,0,0,0.45),0_0_24px_rgba(155,183,212,0.22)] bg-[#1c2432]/95 border border-white/20 overflow-hidden"
            >
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#7b92ad]/60 to-transparent" />
              <div className="space-y-2.5 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] font-label font-bold uppercase tracking-wider rounded-md bg-[#50667f]/30 text-[#9cb4cc] border border-[#7b92ad]/40 transition-transform duration-300 group-hover:scale-105">
                    {p.categoryLabel}
                  </span>
                  <span
                    className={`px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] font-label font-bold uppercase tracking-wider rounded-md ${p.stock > 0
                      ? 'bg-[#141b25] text-slate-300 border border-white/10'
                      : 'bg-[#141b25] text-[#9cb4cc] border border-white/10'
                      }`}
                  >
                    STOK: {p.stock}
                  </span>
                </div>

                <div className="space-y-1 sm:space-y-1.5">
                  <h2 className="text-xs sm:text-base font-headline font-black text-white group-hover:text-blue-100 transition-colors">
                    {p.name}
                  </h2>
                  <p className="text-[10px] sm:text-xs font-label text-[#9cb4cc] font-semibold">{p.specs}</p>
                  <p className="text-[11px] sm:text-xs font-body text-slate-300 leading-relaxed pt-0.5 sm:pt-1">
                    {p.desc}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 sm:pt-5 mt-2.5 sm:mt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[9px] sm:text-[10px] font-label text-slate-400 uppercase tracking-wider block font-bold">
                    Harga
                  </span>
                  <span className="text-sm sm:text-lg font-headline font-black text-[#9cb4cc] tabular-nums block transition-transform duration-300 ease-out group-hover:scale-105 group-hover:text-blue-300">
                    Rp {p.price.toLocaleString('id-ID')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleOrder(p)}
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-[#1d2634] hover:bg-[#253245] border border-[#7b92ad]/40 text-[#9cb4cc] hover:text-white text-[10px] sm:text-xs font-headline uppercase tracking-wider font-bold rounded-lg sm:rounded-xl flex items-center gap-1.5 shadow-sm hover:scale-[1.03] active:scale-95 transition-all duration-200 cursor-pointer"
                  title="Cek ketersediaan produk"
                >
                  <span className="material-symbols-outlined text-sm font-bold text-[#9cb4cc]">shopping_bag</span>
                  <span>Stok Habis</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-black/10">
              <span className="font-body text-xs text-slate-600 font-medium">
                Menampilkan <strong className="text-neutral-900 font-bold">{startIndex + 1}</strong> –{' '}
                <strong className="text-neutral-900 font-bold">
                  {Math.min(startIndex + ITEMS_PER_PAGE, filteredProducts.length)}
                </strong>{' '}
                dari <strong className="text-neutral-900 font-bold">{filteredProducts.length}</strong> produk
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
    );
  }
