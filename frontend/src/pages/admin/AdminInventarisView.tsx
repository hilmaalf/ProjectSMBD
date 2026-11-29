import { useState } from 'react';

const INITIAL_INVENTORY = [
  { id: 1, sku: 'SLT-001', name: 'Pisau Silet Astra Platinum', category: 'Alat Steril & Silet', unit: 'Kotak (100pcs)', stock: 2, minStock: 5, unitPrice: 45000, status: 'Kritis' },
  { id: 2, sku: 'SHV-001', name: 'Shaving Gel Cooling Mint 500ml', category: 'Chemical & Keratin', unit: 'Botol', stock: 1, minStock: 3, unitPrice: 75000, status: 'Kritis' },
  { id: 3, sku: 'NCK-001', name: 'Neck Paper Barber Roll Steril', category: 'Perlengkapan Higienis', unit: 'Roll (5x)', stock: 8, minStock: 3, unitPrice: 35000, status: 'Aman' },
  { id: 4, sku: 'KRT-001', name: 'Obat Keratin Treatment Plus', category: 'Chemical & Keratin', unit: 'Botol 1L', stock: 4, minStock: 2, unitPrice: 220000, status: 'Aman' },
  { id: 5, sku: 'PMD-001', name: 'Matte Clay Strong Hold 100g', category: 'Styling Pomade', unit: 'Pcs', stock: 14, minStock: 5, unitPrice: 60000, status: 'Aman' },
  { id: 6, sku: 'PWD-001', name: 'Volumizing Texture Powder 10g', category: 'Styling Pomade', unit: 'Pcs', stock: 9, minStock: 4, unitPrice: 48000, status: 'Aman' },
  { id: 7, sku: 'ALC-001', name: 'Alkohol 70% Sterilizer Tool 1L', category: 'Perlengkapan Higienis', unit: 'Botol', stock: 6, minStock: 2, unitPrice: 38000, status: 'Aman' },
  { id: 8, sku: 'PRM-001', name: 'Lotion Perming Wave Formula', category: 'Chemical & Keratin', unit: 'Set', stock: 5, minStock: 2, unitPrice: 135000, status: 'Aman' },
];

const INITIAL_LOGS = [
  { id: 1, item: '1x Neck Paper Disposable', capster: 'Doni', station: 'Stasiun 01', time: '10:14 WIB', day: 'Hari Ini' },
  { id: 2, item: '2x Silet Platinum Blade', capster: 'Mas Fahmi', station: 'Stasiun 01', time: '09:40 WIB', day: 'Hari Ini' },
  { id: 3, item: '1x Volumizing Hair Powder 10g', capster: 'Doni', station: 'Stasiun 01', time: '19:20 WIB', day: 'Kemarin' },
  { id: 4, item: '1x Shaving Gel Cooling Mint', capster: 'Mas Fahmi', station: 'Stasiun 01', time: '16:05 WIB', day: 'Kemarin' },
];

export default function AdminInventarisView() {
  const [items, setItems] = useState(INITIAL_INVENTORY);
  const [logs] = useState(INITIAL_LOGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUsageModal, setShowUsageModal] = useState(false);
  const [toast, setToast] = useState(null);

  // New Item Form state
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Styling Pomade');
  const [newItemUnit, setNewItemUnit] = useState('Pcs');
  const [newItemStock, setNewItemStock] = useState('10');
  const [newItemMinStock, setNewItemMinStock] = useState('3');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [addModalError, setAddModalError] = useState(null);

  const showToast = (title, msg) => {
    setToast({ title, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const handleAdjustStock = (id, delta) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newStock = Math.max(0, item.stock + delta);
          const newStatus = newStock <= item.minStock ? 'Kritis' : 'Aman';
          return { ...item, stock: newStock, status: newStatus };
        }
        return item;
      })
    );
  };

  const handleAddItemSubmit = (e) => {
    e.preventDefault();
    setAddModalError(null);

    // 1. Cek kelengkapan semua data input
    if (
      !newItemName.trim() ||
      !newItemCategory.trim() ||
      !newItemUnit.trim() ||
      !String(newItemStock).trim() ||
      !String(newItemMinStock).trim() ||
      !String(newItemPrice).trim()
    ) {
      setAddModalError('Semua data barang wajib diisi secara lengkap sebelum disimpan.');
      return;
    }

    // 2. Cek apakah harga, stok, dan batas minimum berupa angka yang valid
    const isStockNumeric = /^\d+$/.test(String(newItemStock).trim());
    const isMinStockNumeric = /^\d+$/.test(String(newItemMinStock).trim());
    const isPriceNumeric = /^\d+$/.test(String(newItemPrice).trim());

    if (!isStockNumeric || !isMinStockNumeric || !isPriceNumeric) {
      setAddModalError('Harga satuan modal, stok awal, dan batas minimum harus berupa angka yang valid.');
      return;
    }

    const stockNum = parseInt(newItemStock, 10);
    const minNum = parseInt(newItemMinStock, 10);
    const priceNum = parseInt(newItemPrice, 10);

    const newItem = {
      id: Date.now(),
      sku: `MAT-${Math.floor(100 + Math.random() * 900)}`,
      name: newItemName.trim(),
      category: newItemCategory,
      unit: newItemUnit.trim() || 'Pcs',
      stock: stockNum,
      minStock: minNum,
      unitPrice: priceNum,
      status: stockNum <= minNum ? 'Kritis' : 'Aman',
    };

    setItems((prev) => [newItem, ...prev]);
    setShowAddModal(false);
    setNewItemName('');
    setNewItemPrice('');
    setNewItemStock('10');
    setNewItemMinStock('3');
    setAddModalError(null);
    showToast('Barang Ditambahkan', `${newItem.name} berhasil terdaftar di gudang.`);
  };

  const criticalItems = items.filter((i) => i.status === 'Kritis');
  const totalAssets = items.reduce((sum, item) => sum + item.stock * item.unitPrice, 0);

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="w-full bg-transparent flex-grow pb-16">
      {/* Toast Notification with Smooth Slide & Glow */}
      {toast && (
        <div className="fixed bottom-6 right-8 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#1c2432]/95 border border-[#a7c9f8]/40 shadow-[0_10px_30px_rgba(0,0,0,0.5),0_0_20px_rgba(167,201,248,0.25)] text-white backdrop-blur-md animate-fadeSlide">
          <span className="material-symbols-outlined text-[#a7c9f8] text-[22px]">inventory</span>
          <div>
            <p className="font-headline font-bold text-xs uppercase tracking-wider text-[#a7c9f8]">{toast.title}</p>
            <p className="text-xs text-slate-200">{toast.msg}</p>
          </div>
        </div>
      )}

      <div className="p-6 lg:p-10 space-y-8 max-w-[1600px] mx-auto w-full">
        {/* Header Section (on light metallic background) */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-4 border-b border-black/10">
          <div className="space-y-1">
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              LOGISTIK STUDIO
            </span>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              INVENTARIS &amp; STOK
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Monitoring bahan baku studio, alat, krim kimiawi, dan atur stok barang.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowUsageModal(true)}
              className="px-4 py-2.5 rounded-xl bg-[#18212c]/90 hover:bg-[#232d3b] text-white border border-white/15 font-headline text-xs font-bold uppercase tracking-wider transition-all duration-200 flex items-center gap-2 cursor-pointer shadow-md backdrop-blur-sm hover:scale-[1.03] active:scale-95 hover:border-white/30"
            >
              <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">history</span>
              <span>Riwayat Pemakaian</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-[0_0_20px_rgba(255,255,255,0.4)] hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_box</span>
              <span>Tambah Inventaris</span>
            </button>
          </div>
        </div>

        {/* Metric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.2)] hover:-translate-y-1 hover:scale-[1.02] group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#9cb4cc] block">
              TOTAL ITEM INVENTARIS
            </span>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline text-4xl font-black text-white tabular-nums tracking-tight">
                {items.length}
              </span>
              <span className="text-xs text-slate-300 font-headline uppercase tracking-wider font-bold">SKU Terdaftar</span>
            </div>
            <div className="mt-3 text-xs text-[#a7c9f8] font-medium">Bahan baku &amp; retail supply</div>
          </div>

          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.2)] hover:-translate-y-1 hover:scale-[1.02] group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#9cb4cc] block">
              STOK RENDAH
            </span>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline text-4xl font-black text-white tabular-nums tracking-tight">
                {criticalItems.length}
              </span>
              <span className="text-xs text-slate-300 font-headline uppercase tracking-wider font-bold">Perlu Restock</span>
            </div>
            <div className="mt-3 text-xs text-[#a7c9f8] font-medium">Batas minimum tercapai</div>
          </div>

          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.2)] hover:-translate-y-1 hover:scale-[1.02] group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#9cb4cc] block">
              TOTAL NILAI ASET
            </span>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline text-4xl font-black text-white tabular-nums tracking-tight">
                Rp {totalAssets.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="mt-3 text-xs text-[#a7c9f8] font-medium">Kalkulasi modal gudang</div>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="relative rounded-2xl p-4 sm:p-5 shadow-xl metallic-glass bg-[#1c2432]/95 border border-white/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-slate-400 text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari SKU atau nama material..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#131922] text-white text-xs border border-white/10 transition-all duration-200 focus:outline-none focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)] shadow-inner placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['Semua', 'Alat Steril & Silet', 'Chemical & Keratin', 'Perlengkapan Higienis', 'Styling Pomade'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 ${selectedCategory === cat
                    ? 'bg-white text-neutral-900 shadow-md font-black scale-105'
                    : 'bg-[#131922] text-slate-300 hover:text-white border border-white/10 hover:border-white/20'
                    }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        {/* Inventory Data Table */}
        <div className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-headline font-bold uppercase tracking-wider text-[#9cb4cc]">
                  <th className="py-3 px-4">KODE SKU</th>
                  <th className="py-3 px-4">NAMA BARANG</th>
                  <th className="py-3 px-4">KATEGORI</th>
                  <th className="py-3 px-4">STOK SAAT INI</th>
                  <th className="py-3 px-4">MIN. STOK</th>
                  <th className="py-3 px-4">HARGA SATUAN</th>
                  <th className="py-3 px-4">STATUS</th>
                  <th className="py-3 px-4 text-right">AKSI CEPAT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-white/10 hover:shadow-inner transition-all duration-150 group/row">
                    <td className="py-3.5 px-4 font-headline font-black text-[#a7c9f8] tabular-nums">
                      {item.sku}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-headline font-bold text-white text-sm group-hover/row:text-[#a7c9f8] transition-colors">{item.name}</div>
                      <div className="text-[11px] text-slate-400">Satuan: {item.unit}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-medium">{item.category}</td>
                    <td className="py-3.5 px-4 font-headline font-black text-white text-base tabular-nums">
                      {item.stock}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 tabular-nums font-medium">{item.minStock}</td>
                    <td className="py-3.5 px-4 font-headline font-bold text-white tabular-nums">
                      Rp {item.unitPrice.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[10px] font-headline font-black uppercase tracking-wider transition-transform duration-200 group-hover/row:scale-105 shadow-xs ${item.status === 'Kritis'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, -1)}
                          className="w-8 h-8 rounded-xl bg-[#131922] hover:bg-white hover:text-neutral-900 text-slate-300 border border-white/10 flex items-center justify-center font-black text-sm cursor-pointer shadow-sm transition-all duration-200 hover:scale-115 active:scale-90 hover:shadow-[0_0_12px_rgba(167,201,248,0.3)] hover:border-[#a7c9f8]/40"
                          title="Kurangi 1 stok (terpakai)"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, 1)}
                          className="w-8 h-8 rounded-xl bg-[#131922] hover:bg-white hover:text-neutral-900 text-slate-300 border border-white/10 flex items-center justify-center font-black text-sm cursor-pointer shadow-sm transition-all duration-200 hover:scale-115 active:scale-90 hover:shadow-[0_0_12px_rgba(167,201,248,0.3)] hover:border-[#a7c9f8]/40"
                          title="Tambah 1 stok"
                        >
                          +
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Tambah Stok / Master */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-[#1c2432] border border-white/20 p-6 shadow-2xl space-y-4 animate-fadeSlide">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#a7c9f8] text-[22px]">add_box</span>
                <h3 className="font-headline font-black text-base text-white uppercase tracking-wider">
                  Tambah Stok / Master Barang
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddItemSubmit} className="space-y-3.5 text-xs">
              {/* Pesan Error dengan ! merah tepat di atas kotakan input */}
              {addModalError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/15 border border-rose-500/50 text-rose-300 text-xs font-medium animate-fadeSlide">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[10px] shrink-0">
                    !
                  </span>
                  <span>{addModalError}</span>
                </div>
              )}

              <div>
                <label className="block font-headline uppercase tracking-wider text-slate-300 font-bold mb-1">
                  Nama Produk / Material
                </label>
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => {
                    setNewItemName(e.target.value);
                    if (addModalError) setAddModalError(null);
                  }}
                  placeholder="Contoh: Sea Salt Spray 150ml"
                  className="w-full bg-[#131922] text-white px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#a7c9f8] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-headline uppercase tracking-wider text-slate-300 font-bold mb-1">
                    Kategori
                  </label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => {
                      setNewItemCategory(e.target.value);
                      if (addModalError) setAddModalError(null);
                    }}
                    className="w-full bg-[#131922] text-white px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#a7c9f8] cursor-pointer"
                  >
                    <option value="Styling Pomade">Styling Pomade</option>
                    <option value="Chemical & Keratin">Chemical &amp; Keratin</option>
                    <option value="Alat Steril & Silet">Alat Steril &amp; Silet</option>
                    <option value="Perlengkapan Higienis">Perlengkapan Higienis</option>
                  </select>
                </div>
                <div>
                  <label className="block font-headline uppercase tracking-wider text-slate-300 font-bold mb-1">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={newItemUnit}
                    onChange={(e) => {
                      setNewItemUnit(e.target.value);
                      if (addModalError) setAddModalError(null);
                    }}
                    placeholder="Pcs / Botol / Kotak / Roll"
                    className="w-full bg-[#131922] text-white px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#a7c9f8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-headline uppercase tracking-wider text-slate-300 font-bold mb-1">
                    Stok Awal Fisik
                  </label>
                  <input
                    type="text"
                    value={newItemStock}
                    onChange={(e) => {
                      setNewItemStock(e.target.value);
                      if (addModalError) setAddModalError(null);
                    }}
                    placeholder="Contoh: 10"
                    className="w-full bg-[#131922] text-white px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#a7c9f8]"
                  />
                </div>
                <div>
                  <label className="block font-headline uppercase tracking-wider text-slate-300 font-bold mb-1">
                    Batas Minimum (Reorder Alert)
                  </label>
                  <input
                    type="text"
                    value={newItemMinStock}
                    onChange={(e) => {
                      setNewItemMinStock(e.target.value);
                      if (addModalError) setAddModalError(null);
                    }}
                    placeholder="Contoh: 3"
                    className="w-full bg-[#131922] text-white px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#a7c9f8]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-headline uppercase tracking-wider text-slate-300 font-bold mb-1">
                  Harga Satuan Modal (Rp)
                </label>
                <input
                  type="text"
                  value={newItemPrice}
                  onChange={(e) => {
                    setNewItemPrice(e.target.value);
                    if (addModalError) setAddModalError(null);
                  }}
                  placeholder="Contoh: 35000"
                  className="w-full bg-[#131922] text-white px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#a7c9f8]"
                />
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-headline font-bold uppercase text-[11px] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline font-black uppercase text-[11px] shadow-md hover:scale-[1.03] active:scale-95 transition-all cursor-pointer"
                >
                  Simpan Barang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Log Riwayat Pemakaian */}
      {showUsageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-[#1c2432] border border-white/20 p-6 shadow-2xl space-y-4 animate-fadeSlide">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#a7c9f8] text-[22px]">history</span>
                <h3 className="font-headline font-black text-base text-white uppercase tracking-wider">
                  Log Riwayat Pemakaian Bahan Barbershop
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUsageModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto max-h-96 space-y-2.5 text-xs">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 rounded-xl bg-[#131922] border border-white/5 flex items-center justify-between hover:border-white/15 transition-colors"
                >
                  <div>
                    <span className="font-headline font-bold text-white block text-sm">{log.item}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#a7c9f8] font-headline font-bold block tabular-nums">{log.time}</span>
                    <span className="text-[10px] text-slate-400 font-headline uppercase font-medium">{log.day}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setShowUsageModal(false)}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-headline font-bold uppercase text-xs cursor-pointer hover:scale-105 active:scale-95 transition-all"
              >
                Tutup Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
