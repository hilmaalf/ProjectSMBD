import { useState, useRef } from 'react';

const INITIAL_TREATMENTS = [
  {
    id: 1,
    name: 'Haircut (Hairwash, Styling)',
    category: 'haircut',
    categoryLabel: 'Haircut',
    duration: '35 Menit',
    price: 45000,
    active: true,
    desc: 'Potong presisi lengkap cuci rambut dan styling.',
    icon: 'content_cut',
  },
  {
    id: 2,
    name: 'Haircut Only',
    category: 'haircut',
    categoryLabel: 'Haircut',
    duration: '25 Menit',
    price: 35000,
    active: true,
    desc: 'Potong rambut cepat, blow & dry rapi.',
    icon: 'content_cut',
  },
  {
    id: 3,
    name: 'Smooth Keratin Intensive',
    category: 'keratin',
    categoryLabel: 'Keratin Service',
    duration: '180 Menit',
    price: 255000,
    active: true,
    desc: 'Perawatan nutrisi keratin rambut berkilau.',
    icon: 'spa',
  },
  {
    id: 4,
    name: 'Messy Perm Textured',
    category: 'perm',
    categoryLabel: 'Perm Service',
    duration: '150 Menit',
    price: 200000,
    active: true,
    desc: 'Pengeritingan gaya ikal natural modern.',
    icon: 'waves',
  },
  {
    id: 5,
    name: 'Down Perm Side Flattening',
    category: 'perm',
    categoryLabel: 'Perm Service',
    duration: '30 Menit',
    price: 75000,
    active: false,
    desc: 'Perapihan rambut samping agar tidak mengembang.',
    icon: 'architecture',
  },
];

const INITIAL_PRODUCTS = [
  {
    id: 1,
    name: 'Matte Clay Pomade (100g)',
    category: 'styling',
    categoryLabel: 'Styling Grooming',
    stock: '0 Pcs',
    stockCount: 0,
    price: 85000,
    icon: 'inventory_2',
    isCritical: true,
  },
  {
    id: 2,
    name: 'Volumizing Powder (15g)',
    category: 'styling',
    categoryLabel: 'Styling Grooming',
    stock: '0 Pcs',
    stockCount: 0,
    price: 65000,
    icon: 'inventory_2',
    isCritical: true,
  },
  {
    id: 3,
    name: 'Silet Cukur Platinum Pro (Pack)',
    category: 'alat',
    categoryLabel: 'Shaving',
    stock: '0 Pack',
    stockCount: 0,
    price: 25000,
    icon: 'inventory_2',
    isCritical: true,
  },
  {
    id: 4,
    name: 'Obat Keratin Formula (500ml)',
    category: 'treatment',
    categoryLabel: 'Salon Supply Pro',
    stock: '0 Botol',
    stockCount: 0,
    price: 120000,
    icon: 'spa',
    isCritical: true,
  },
];

export default function AdminLayananProdukView() {
  const [treatments, setTreatments] = useState(INITIAL_TREATMENTS);
  const [products, setProducts] = useState(INITIAL_PRODUCTS);

  const [searchTreatment, setSearchTreatment] = useState('');
  const [searchProduct, setSearchProduct] = useState('');

  // Editing state for Treatment
  const [editingTreatmentId, setEditingTreatmentId] = useState(null);
  const [tName, setTName] = useState('');
  const [tDuration, setTDuration] = useState('30 Menit');
  const [tPrice, setTPrice] = useState('45000');
  const [tStatus, setTStatus] = useState('aktif');
  const [tCategory, setTCategory] = useState('haircut');
  const [tDesc, setTDesc] = useState('');

  // Editing state for Product
  const [editingProductId, setEditingProductId] = useState(null);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState('styling');
  const [pPrice, setPPrice] = useState('85000');
  const [pStock, setPStock] = useState('0 Pcs');

  // Error handling states for Treatment & Product
  const [treatmentError, setTreatmentError] = useState(null);
  const [productError, setProductError] = useState(null);

  // Toast state
  const [toast, setToast] = useState(null);

  const treatmentFormRef = useRef(null);
  const productFormRef = useRef(null);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // ================= TREATMENT CRUD =================
  const handleEditTreatment = (item) => {
    setEditingTreatmentId(item.id);
    setTName(item.name);
    setTDuration(item.duration);
    setTPrice(item.price.toString());
    setTStatus(item.active ? 'aktif' : 'nonaktif');
    setTCategory(item.category || 'haircut');
    setTDesc(item.desc || '');

    if (treatmentFormRef.current) {
      treatmentFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    showToast(`Memuat data "${item.name}" ke panel editor`);
  };

  const handleResetTreatmentForm = () => {
    setEditingTreatmentId(null);
    setTName('');
    setTDuration('30 Menit');
    setTPrice('45000');
    setTStatus('aktif');
    setTCategory('haircut');
    setTDesc('');
    setTreatmentError(null);
  };

  const handleDeleteTreatment = (id, name) => {
    setTreatments((prev) => prev.filter((t) => t.id !== id));
    if (editingTreatmentId === id) {
      handleResetTreatmentForm();
    }
    showToast(`Treatment "${name}" berhasil dihapus`);
  };

  const handleSaveTreatment = (e) => {
    e.preventDefault();
    const trimmedName = tName.trim();
    if (!trimmedName) {
      setTreatmentError('Nama treatment wajib diisi.');
      return;
    }

    // Cek duplikasi di database (case-insensitive)
    const isDuplicate = treatments.some(
      (t) => t.name.toLowerCase() === trimmedName.toLowerCase() && t.id !== editingTreatmentId
    );
    if (isDuplicate) {
      setTreatmentError(`Treatment "${trimmedName}" sudah tercatat di database. Harap gunakan nama lain.`);
      return;
    }
    setTreatmentError(null);

    const categoryMap = {
      haircut: 'Haircut',
      keratin: 'Keratin Service',
      perm: 'Perm Service',
    };

    if (editingTreatmentId) {
      // Update existing
      setTreatments((prev) =>
        prev.map((t) =>
          t.id === editingTreatmentId
            ? {
              ...t,
              name: trimmedName,
              duration: tDuration.trim(),
              price: parseInt(tPrice, 10) || 45000,
              active: tStatus === 'aktif',
              category: tCategory,
              categoryLabel: categoryMap[tCategory] || 'Haircut',
              desc: tDesc.trim(),
            }
            : t
        )
      );
      showToast(`Treatment "${trimmedName}" berhasil diperbarui`);
      handleResetTreatmentForm();
    } else {
      // Create new
      const newTreatment = {
        id: Date.now(),
        name: trimmedName,
        duration: tDuration.trim() || '30 Menit',
        price: parseInt(tPrice, 10) || 45000,
        active: tStatus === 'aktif',
        category: tCategory,
        categoryLabel: categoryMap[tCategory] || 'Haircut',
        desc: tDesc.trim() || 'Layanan pangkas profesional Studio Cukur.',
        icon: 'content_cut',
      };
      setTreatments((prev) => [...prev, newTreatment]);
      showToast('Treatment baru berhasil disimpan ke katalog');
      handleResetTreatmentForm();
    }
  };

  // ================= PRODUCT CRUD =================
  const handleEditProduct = (item) => {
    setEditingProductId(item.id);
    setPName(item.name);
    setPCategory(item.category || 'styling');
    setPPrice(item.price.toString());
    setPStock(item.stock || '0 Pcs');
    setProductError(null);

    if (productFormRef.current) {
      productFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    showToast(`Memuat data "${item.name}" ke panel editor`);
  };

  const handleResetProductForm = () => {
    setEditingProductId(null);
    setPName('');
    setPCategory('styling');
    setPPrice('85000');
    setPStock('0 Pcs');
    setProductError(null);
  };

  const handleDeleteProduct = (id, name) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (editingProductId === id) {
      handleResetProductForm();
    }
    showToast(`Produk "${name}" berhasil dihapus`);
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    const trimmedName = pName.trim();
    if (!trimmedName) {
      setProductError('Nama produk wajib diisi.');
      return;
    }

    // Cek duplikasi di database (case-insensitive)
    const isDuplicate = products.some(
      (p) => p.name.toLowerCase() === trimmedName.toLowerCase() && p.id !== editingProductId
    );
    if (isDuplicate) {
      setProductError(`Produk "${trimmedName}" sudah tercatat di database. Harap gunakan nama lain.`);
      return;
    }
    setProductError(null);

    const categoryMap = {
      styling: 'Styling Grooming',
      treatment: 'Salon Supply Pro',
      alat: 'Shaving & Tools',
      haircare: 'Hair Tonic / Shampoo',
    };

    if (editingProductId) {
      // Update existing
      setProducts((prev) =>
        prev.map((p) =>
          p.id === editingProductId
            ? {
              ...p,
              name: pName.trim(),
              category: pCategory,
              categoryLabel: categoryMap[pCategory] || 'Styling Grooming',
              price: parseInt(pPrice, 10) || 85000,
              stock: pStock.trim() || '0 Pcs',
              stockCount: parseInt(pStock, 10) || 0,
              isCritical: pStock.includes('0') || parseInt(pStock, 10) < 5,
            }
            : p
        )
      );
      showToast(`Produk "${pName}" berhasil diperbarui`);
      handleResetProductForm();
    } else {
      // Create new
      const newProduct = {
        id: Date.now(),
        name: pName.trim(),
        category: pCategory,
        categoryLabel: categoryMap[pCategory] || 'Styling Grooming',
        price: parseInt(pPrice, 10) || 85000,
        stock: pStock.trim() || '0 Pcs',
        stockCount: parseInt(pStock, 10) || 0,
        icon: pCategory === 'treatment' ? 'spa' : 'inventory_2',
        isCritical: pStock.includes('0') || parseInt(pStock, 10) < 5,
      };
      setProducts((prev) => [...prev, newProduct]);
      showToast('Produk retail baru berhasil disimpan ke stok');
      handleResetProductForm();
    }
  };

  // Filtered lists
  const filteredTreatments = treatments.filter((t) =>
    t.name.toLowerCase().includes(searchTreatment.toLowerCase()) ||
    t.categoryLabel.toLowerCase().includes(searchTreatment.toLowerCase())
  );

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchProduct.toLowerCase()) ||
    p.categoryLabel.toLowerCase().includes(searchProduct.toLowerCase())
  );

  return (
    <div className="w-full bg-transparent flex-grow pb-16">
      {/* Toast Notification with Smooth Slide & Glow */}
      {toast && (
        <div className="fixed bottom-6 right-8 px-5 py-3.5 rounded-2xl bg-[#1c2432]/95 border border-[#a7c9f8]/40 shadow-[0_10px_30px_rgba(0,0,0,0.5),0_0_20px_rgba(167,201,248,0.25)] text-white font-headline text-xs font-bold uppercase tracking-wider z-50 flex items-center gap-3 backdrop-blur-md animate-fadeSlide">
          <span className="material-symbols-outlined text-[#a7c9f8] text-[20px]">check_circle</span>
          <span>{toast}</span>
        </div>
      )}

      <div className="p-6 lg:p-10 space-y-8 max-w-[1440px]">
        {/* Top Header / Context Header (on light metallic background) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-black/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-headline font-bold uppercase tracking-widest text-slate-700">
              <span>KATALOG MASTER DATA</span>
            </div>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              LAYANAN &amp; PRODUK
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Pengecekan dan pengaturan tambah, edit, hapus layanan serta produk dari catalog customer.
            </p>
          </div>
        </div>

        {/* ================= TABLE 1: DAFTAR TREATMENT ================= */}
        <div className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#232d3b] border border-white/15 flex items-center justify-center text-[#a7c9f8] shadow-sm group-hover:scale-105 transition-transform duration-200">
                <span className="material-symbols-outlined text-[19px]">content_cut</span>
              </div>
              <div>
                <span className="font-headline text-[10px] uppercase tracking-widest text-[#9cb4cc] font-bold block">
                  DATA LAYANAN
                </span>
                <h2 className="font-headline font-black text-sm text-white tracking-wide">
                  DAFTAR TREATMENT ({filteredTreatments.length})
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131922] border border-white/10 text-xs text-slate-300 w-full sm:w-64 shadow-inner focus-within:border-[#a7c9f8] focus-within:ring-2 focus-within:ring-[#a7c9f8]/30 focus-within:scale-[1.015] focus-within:shadow-[0_0_15px_rgba(167,201,248,0.25)] hover:border-white/20 transition-all duration-200">
                <span className="material-symbols-outlined text-slate-400 text-[18px]">search</span>
                <input
                  type="text"
                  value={searchTreatment}
                  onChange={(e) => setSearchTreatment(e.target.value)}
                  placeholder="Cari treatment..."
                  className="bg-transparent border-none outline-none text-xs w-full text-white placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-[11px] font-headline uppercase tracking-wider text-[#9cb4cc] border-b border-white/10">
                  <th className="py-3 px-4 font-bold">NAMA LAYANAN</th>
                  <th className="py-3 px-4 font-bold text-center">DURASI</th>
                  <th className="py-3 px-4 font-bold text-right">TARIF (RP)</th>
                  <th className="py-3 px-4 font-bold text-center">STATUS</th>
                  <th className="py-3 px-4 font-bold text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredTreatments.map((t) => (
                  <tr key={t.id} className="hover:bg-white/10 hover:shadow-inner transition-all duration-150 group/row">
                    <td className="py-3.5 px-4">
                      <div>
                        <div className="font-headline font-bold text-sm text-white group-hover/row:text-[#a7c9f8] transition-colors">{t.name}</div>
                        <span className="text-[11px] text-slate-400">{t.categoryLabel}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-3 py-1 rounded-full bg-[#131922] border border-white/10 font-headline font-black text-white tabular-nums text-[11px]">
                        {t.duration}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-headline font-black text-sm text-white tabular-nums">
                        Rp {t.price.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#131922] border border-white/10 font-headline text-[10px] uppercase font-bold text-white">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${t.active ? 'bg-[#a7c9f8] shadow-[0_0_8px_#a7c9f8]' : 'bg-slate-500'}`}
                        ></span>
                        {t.active ? 'AKTIF' : 'NONAKTIF'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => handleEditTreatment(t)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white text-slate-300 hover:text-neutral-900 transition-all duration-200 cursor-pointer shadow-sm hover:scale-110 active:scale-90"
                          title="Edit Layanan"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTreatment(t.id, t.name)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition-all duration-200 cursor-pointer border border-white/5 hover:border-rose-500/30 hover:scale-110 active:scale-90"
                          title="Hapus Layanan"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ================= TABLE 2: DAFTAR PRODUK ================= */}
        <div className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#232d3b] border border-white/15 flex items-center justify-center text-[#a7c9f8] shadow-sm group-hover:scale-105 transition-transform duration-200">
                <span className="material-symbols-outlined text-[19px]">inventory_2</span>
              </div>
              <div>
                <span className="font-headline text-[10px] uppercase tracking-widest text-[#9cb4cc] font-bold block">
                  DATA LAYANAN
                </span>
                <h2 className="font-headline font-black text-sm text-white tracking-wide">
                  DAFTAR PRODUK ({filteredProducts.length})
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131922] border border-white/10 text-xs text-slate-300 w-full sm:w-64 shadow-inner focus-within:border-[#a7c9f8] focus-within:ring-2 focus-within:ring-[#a7c9f8]/30 focus-within:scale-[1.015] focus-within:shadow-[0_0_15px_rgba(167,201,248,0.25)] hover:border-white/20 transition-all duration-200">
                <span className="material-symbols-outlined text-slate-400 text-[18px]">search</span>
                <input
                  type="text"
                  value={searchProduct}
                  onChange={(e) => setSearchProduct(e.target.value)}
                  placeholder="Cari produk..."
                  className="bg-transparent border-none outline-none text-xs w-full text-white placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-[11px] font-headline uppercase tracking-wider text-[#9cb4cc] border-b border-white/10">
                  <th className="py-3 px-4 font-bold">NAMA PRODUK</th>
                  <th className="py-3 px-4 font-bold text-center">STOK TERSEDIA</th>
                  <th className="py-3 px-4 font-bold text-right">HARGA JUAL (RP)</th>
                  <th className="py-3 px-4 font-bold text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-white/10 hover:shadow-inner transition-all duration-150 group/row">
                    <td className="py-3.5 px-4">
                      <div>
                        <div className="font-headline font-bold text-sm text-white group-hover/row:text-[#a7c9f8] transition-colors">{p.name}</div>
                        <span className="text-[11px] text-slate-400">{p.categoryLabel}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-3 py-1 rounded-full font-headline font-black tabular-nums text-[11px] border ${p.stockCount === 0 || p.stock.startsWith('0') || p.isCritical
                          ? 'bg-[#2a1b1b] text-rose-300 border-rose-500/30 shadow-[0_0_8px_rgba(244,63,94,0.15)]'
                          : 'bg-[#131922] text-[#a7c9f8] border-white/10'
                          }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-headline font-black text-sm text-white tabular-nums">
                        Rp {p.price.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => handleEditProduct(p)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white text-slate-300 hover:text-neutral-900 transition-all duration-200 cursor-pointer shadow-sm hover:scale-110 active:scale-90"
                          title="Edit Produk"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition-all duration-200 cursor-pointer border border-white/5 hover:border-rose-500/30 hover:scale-110 active:scale-90"
                          title="Hapus Produk"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ================= FORMS: 2 COLUMNS (TREATMENT & PRODUK) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Form 1: Registrasi / Edit Treatment */}
          <div
            ref={treatmentFormRef}
            className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />

            <div className="flex items-start justify-between pb-4 mb-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#232d3b] text-[#a7c9f8] border border-white/15 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200">
                  <span className="material-symbols-outlined text-[19px]">content_cut</span>
                </div>
                <div>
                  <span className="font-headline text-[10px] uppercase tracking-wider text-[#a7c9f8] font-bold block">
                    {editingTreatmentId ? 'EDIT TREATMENT' : 'TAMBAH TREATMENT BARU'}
                  </span>
                  <h3 className="font-headline font-black text-sm text-white">
                    {editingTreatmentId ? 'Perbarui Data Treatment' : 'Registrasi Treatment ke Katalog'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetTreatmentForm}
                className="text-slate-400 hover:text-white transition-all duration-200 cursor-pointer p-1.5 rounded-xl hover:bg-white/10 hover:scale-110 active:scale-90"
                title="Reset Form"
              >
                <span className="material-symbols-outlined text-[20px]">refresh</span>
              </button>
            </div>

            <form onSubmit={handleSaveTreatment} className="space-y-4">
              <div className="space-y-3.5">
                <div>
                  <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                    NAMA TREATMENT
                  </label>

                  {/* Pesan Error dengan ! merah tepat di atas kotakan input */}
                  {treatmentError && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 mb-2 rounded-lg bg-rose-500/15 border border-rose-500/50 text-rose-300 text-xs font-medium animate-fadeSlide">
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] shrink-0">
                        !
                      </span>
                      <span>{treatmentError}</span>
                    </div>
                  )}

                  <div>
                    <input
                      type="text"
                      value={tName}
                      onChange={(e) => {
                        setTName(e.target.value);
                        if (treatmentError) setTreatmentError(null);
                      }}
                      placeholder="Contoh: Beard Trim"
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border shadow-inner placeholder:text-slate-500 transition-all duration-200 ${treatmentError
                        ? 'border-rose-500 ring-2 ring-rose-500/30'
                        : 'border-white/10 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)]'
                        }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      DURASI LAYANAN
                    </label>
                    <div>
                      <input
                        type="text"
                        required
                        value={tDuration}
                        onChange={(e) => setTDuration(e.target.value)}
                        placeholder="30 Menit"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border border-white/10 shadow-inner placeholder:text-slate-500 transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      TARIF LAYANAN (RP)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 font-headline font-bold text-xs text-slate-400">
                        Rp
                      </span>
                      <input
                        type="number"
                        required
                        step="1000"
                        value={tPrice}
                        onChange={(e) => setTPrice(e.target.value)}
                        placeholder="45000"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#131922] text-sm font-headline font-bold text-white tabular-nums outline-none border border-white/10 shadow-inner placeholder:text-slate-500 transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      STATUS LAYANAN
                    </label>
                    <select
                      value={tStatus}
                      onChange={(e) => setTStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border border-white/10 shadow-inner cursor-pointer transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                    >
                      <option value="aktif">AKTIF</option>
                      <option value="nonaktif">NONAKTIF</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      KATEGORI TREATMENT
                    </label>
                    <select
                      value={tCategory}
                      onChange={(e) => setTCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border border-white/10 shadow-inner cursor-pointer transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                    >
                      <option value="haircut">Haircut</option>
                      <option value="keratin">Keratin Service</option>
                      <option value="perm">Perm Service</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                    DESKRIPSI SINGKAT
                  </label>
                  <input
                    type="text"
                    value={tDesc}
                    onChange={(e) => setTDesc(e.target.value)}
                    placeholder="Contoh: Cukur jenggot dan kumis dengan style"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border border-white/10 shadow-inner placeholder:text-slate-500 transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                  />
                </div>
              </div>

              <div className="pt-4 mt-2 border-t border-white/10 flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-white text-neutral-900 font-headline text-xs uppercase tracking-wider font-black hover:bg-slate-200 transition-all duration-200 shadow-md hover:shadow-[0_0_20px_rgba(255,255,255,0.4)] hover:scale-[1.03] active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">
                    {editingTreatmentId ? 'save' : 'add'}
                  </span>
                  <span>{editingTreatmentId ? 'SIMPAN PERUBAHAN' : 'TAMBAH TREATMENT'}</span>
                </button>

                {editingTreatmentId && (
                  <button
                    type="button"
                    onClick={handleResetTreatmentForm}
                    className="text-xs text-slate-400 hover:text-white uppercase font-bold transition-colors cursor-pointer"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Form 2: Registrasi / Edit Produk */}
          <div
            ref={productFormRef}
            className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#a7c9f8]/40 to-transparent pointer-events-none" />

            <div className="flex items-start justify-between pb-4 mb-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#232d3b] text-[#a7c9f8] border border-white/15 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200">
                  <span className="material-symbols-outlined text-[19px]">inventory_2</span>
                </div>
                <div>
                  <span className="font-headline text-[10px] uppercase tracking-wider text-[#a7c9f8] font-bold block">
                    {editingProductId ? 'EDIT PRODUK' : 'TAMBAH PRODUK BARU'}
                  </span>
                  <h3 className="font-headline font-black text-sm text-white">
                    {editingProductId ? 'Perbarui Data Produk' : 'Registrasi Pproduk ke Katalog'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetProductForm}
                className="text-slate-400 hover:text-white transition-all duration-200 cursor-pointer p-1.5 rounded-xl hover:bg-white/10 hover:scale-110 active:scale-90"
                title="Reset Form"
              >
                <span className="material-symbols-outlined text-[20px]">refresh</span>
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="space-y-3.5">
                <div>
                  <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                    NAMA PRODUK
                  </label>

                  {/* Pesan Error dengan ! merah tepat di atas kotakan input */}
                  {productError && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 mb-2 rounded-lg bg-rose-500/15 border border-rose-500/50 text-rose-300 text-xs font-medium animate-fadeSlide">
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] shrink-0">
                        !
                      </span>
                      <span>{productError}</span>
                    </div>
                  )}

                  <div className="relative">
                    <input
                      type="text"
                      value={pName}
                      onChange={(e) => {
                        setPName(e.target.value);
                        if (productError) setProductError(null);
                      }}
                      placeholder="Contoh: Matte Clay Pomade 100g"
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border shadow-inner placeholder:text-slate-500 transition-all duration-200 ${productError
                        ? 'border-rose-500 ring-2 ring-rose-500/30'
                        : 'border-white/10 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)]'
                        }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      KATEGORI PRODUK
                    </label>
                    <select
                      value={pCategory}
                      onChange={(e) => setPCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border border-white/10 shadow-inner cursor-pointer transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                    >
                      <option value="styling">Styling &amp; Pomade</option>
                      <option value="treatment">Chemical / Treatment</option>
                      <option value="alat">Alat &amp; Shaving</option>
                      <option value="haircare">Hair Tonic / Shampoo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      HARGA JUAL (RP)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 font-headline font-bold text-xs text-slate-400">
                        Rp
                      </span>
                      <input
                        type="number"
                        required
                        step="1000"
                        value={pPrice}
                        onChange={(e) => setPPrice(e.target.value)}
                        placeholder="85000"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#131922] text-sm font-headline font-bold text-white tabular-nums outline-none border border-white/10 shadow-inner placeholder:text-slate-500 transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-headline text-[11px] uppercase tracking-wider text-slate-300 font-bold mb-1.5">
                      STOK (PCS / UNIT)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={pStock}
                        onChange={(e) => setPStock(e.target.value)}
                        placeholder="Contoh: 24 Pcs"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#131922] text-xs text-white font-body outline-none border border-white/10 shadow-inner placeholder:text-slate-500 transition-all duration-200 focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30"
                      />
                      <span className="material-symbols-outlined absolute right-3.5 top-2.5 text-slate-400 text-[16px]">
                        pin
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-2 border-t border-white/10 flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-white text-neutral-900 font-headline text-xs uppercase tracking-wider font-black hover:bg-slate-200 transition-all duration-200 shadow-md hover:shadow-[0_0_20px_rgba(255,255,255,0.4)] hover:scale-[1.03] active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">
                    {editingProductId ? 'save' : 'add'}
                  </span>
                  <span>{editingProductId ? 'SIMPAN PERUBAHAN' : 'TAMBAH PRODUK'}</span>
                </button>

                {editingProductId && (
                  <button
                    type="button"
                    onClick={handleResetProductForm}
                    className="text-xs text-slate-400 hover:text-white uppercase font-bold transition-colors cursor-pointer"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
