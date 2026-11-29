import { useState, useMemo } from 'react';

const INITIAL_TRANSACTIONS = [
  { id: 'TRX-001', time: '08.30', customer: 'Bima S.', item: 'Gentleman Haircut', amount: 45000, status: 'Lunas' },
  { id: 'TRX-002', time: '09.05', customer: 'Rian P.', item: 'Messy Texture Perm + Styling', amount: 200000, status: 'Lunas' },
  { id: 'TRX-003', time: '09.45', customer: 'Hilma Al', item: 'Haircut Signature & Cold Towel', amount: 45000, status: 'Lunas' },
  { id: 'TRX-004', time: '10.15', customer: 'Kevin Wijaya', item: 'Haircut + Matte Clay Pomade', amount: 130000, status: 'Lunas' },
  { id: 'TRX-005', time: '10.50', customer: 'Dian Nugroho', item: 'Haircut Only (Blow and Dry)', amount: 35000, status: 'Lunas' },
  { id: 'TRX-006', time: '11.20', customer: 'Fajar Pratama', item: 'Smooth Keratin Nourish', amount: 255000, status: 'Lunas' },
  { id: 'TRX-007', time: '11.55', customer: 'Agus Santoso', item: 'Beard Shave & Hot Towel Clean', amount: 35000, status: 'Lunas' },
  { id: 'TRX-008', time: '12.30', customer: 'Rudi Hartono', item: 'Gentleman Haircut', amount: 45000, status: 'Lunas' },
  { id: 'TRX-009', time: '13.10', customer: 'Bagas Aditya', item: 'Design Perming Full', amount: 250000, status: 'Lunas' },
  { id: 'TRX-010', time: '13.45', customer: 'Wahyu Hidayat', item: 'Volumizing Powder 10g', amount: 65000, status: 'Lunas' },
];

const CHART_DATASETS = {
  today: {
    title: 'TREN TRANSAKSI PER JAM (HARI INI)',
    points: [
      { label: '08:00', value: 45000, trx: 1, desc: '1 Trx • Gentleman Haircut' },
      { label: '09:00', value: 245000, trx: 2, desc: '2 Trx • Perm & Styling, Signature' },
      { label: '10:00', value: 165000, trx: 2, desc: '2 Trx • Pomade & Blow Dry' },
      { label: '11:00', value: 290000, trx: 2, desc: '2 Trx • Keratin Nourish, Shave' },
      { label: '12:00', value: 45000, trx: 1, desc: '1 Trx • Gentleman Haircut' },
      { label: '13:00', value: 315000, trx: 2, desc: '2 Trx • Full Perming, Hair Powder' },
      { label: '14:00', value: 0, trx: 0, desc: '0 Trx • Jam Istirahat Studio' },
    ],
  },
  week: {
    title: 'TREN 7 HARI TERAKHIR',
    points: [
      { label: 'Sen (23)', value: 850000, trx: 8, desc: '8 Transaksi Selesai' },
      { label: 'Sel (24)', value: 920000, trx: 9, desc: '9 Transaksi Selesai' },
      { label: 'Rab (25)', value: 1050000, trx: 10, desc: '10 Transaksi Selesai' },
      { label: 'Kam (26)', value: 780000, trx: 7, desc: '7 Transaksi Selesai' },
      { label: 'Jum (27)', value: 1250000, trx: 12, desc: '12 Transaksi Selesai' },
      { label: 'Sab (28)', value: 1680000, trx: 16, desc: '16 Transaksi (Peak Weekend)' },
      { label: 'Min (29)', value: 1105000, trx: 10, desc: '10 Transaksi Selesai (Hari Ini)' },
    ],
  },
  month: {
    title: 'TREN 30 HARI TERAKHIR',
    points: [
      { label: 'Minggu 1', value: 6200000, trx: 58, desc: '58 Transaksi • Rata-rata Rp 106rb' },
      { label: 'Minggu 2', value: 7450000, trx: 69, desc: '69 Transaksi • Rata-rata Rp 108rb' },
      { label: 'Minggu 3', value: 8100000, trx: 75, desc: '75 Transaksi • Rata-rata Rp 108rb' },
      { label: 'Minggu 4', value: 9350000, trx: 84, desc: '84 Transaksi • Rata-rata Rp 111rb' },
    ],
  },
};

export default function AdminRekapOmsetView() {
  const [transactions] = useState(INITIAL_TRANSACTIONS);
  const [searchQuery, setSearchQuery] = useState('');
  const [showClosingModal, setShowClosingModal] = useState(false);
  const [actualConfirmed, setActualConfirmed] = useState('1.105.000');
  const [shiftNotes, setShiftNotes] = useState('');
  const [isShiftClosed, setIsShiftClosed] = useState(false);
  const [toast, setToast] = useState(null);

  // Line Chart States (Streamlit style)
  const [timeframe, setTimeframe] = useState('today'); // 'today' | 'week' | 'month'
  const [metricMode, setMetricMode] = useState('omset'); // 'omset' | 'trx'
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const showToast = (title, msg) => {
    setToast({ title, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const handleExportCSV = () => {
    const headers = 'No. Transaksi,Jam,Nama Pelanggan,Layanan/Produk,Nominal,Status\n';
    const rows = transactions
      .map(
        (t) =>
          `"${t.id}","${t.time}","${t.customer}","${t.item}","${t.amount}","${t.status}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `rekap-omset-general-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Ekspor Berhasil', 'File rekapitulasi transaksi CSV berhasil diunduh.');
  };

  const handleClosingShift = () => {
    setIsShiftClosed(true);
    setShowClosingModal(false);
    showToast('Buku Shift Ditutup', 'Rekonsiliasi transaksi kasir berhasil dikunci.');
  };

  // General KPI Calculations (No Tunai / QRIS split)
  const grandTotal = useMemo(() => {
    return transactions.reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalTransactions = transactions.length;
  const averageOrderValue = totalTransactions > 0 ? Math.round(grandTotal / totalTransactions) : 0;

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const q = searchQuery.toLowerCase();
      return (
        t.customer.toLowerCase().includes(q) ||
        t.item.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery]);

  // Current Active Chart Data
  const currentDataset = CHART_DATASETS[timeframe];
  const chartPoints = currentDataset.points;

  // Chart Geometry Coordinates
  const svgWidth = 860;
  const svgHeight = 240;
  const paddingLeft = 70;
  const paddingRight = 40;
  const paddingTop = 25;
  const paddingBottom = 45;

  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;

  const values = chartPoints.map((p) => (metricMode === 'omset' ? p.value : p.trx));
  const rawMax = Math.max(...values, 1);
  const maxVal = metricMode === 'omset' ? Math.ceil(rawMax / 50000) * 50000 || 100000 : Math.max(rawMax, 4);

  const coordinates = useMemo(() => {
    const n = chartPoints.length;
    return chartPoints.map((p, i) => {
      const val = metricMode === 'omset' ? p.value : p.trx;
      const x = paddingLeft + (i / (n - 1)) * chartW;
      const y = paddingTop + chartH - (val / maxVal) * chartH;
      return { x, y, ...p, val };
    });
  }, [chartPoints, metricMode, maxVal, chartW, chartH]);

  // Smooth Cubic Bezier Line Generator
  const curvedLinePath = useMemo(() => {
    if (coordinates.length === 0) return '';
    if (coordinates.length === 1) return `M ${coordinates[0].x} ${coordinates[0].y}`;
    let path = `M ${coordinates[0].x} ${coordinates[0].y}`;
    for (let i = 0; i < coordinates.length - 1; i++) {
      const curr = coordinates[i];
      const next = coordinates[i + 1];
      const ctrlX = (curr.x + next.x) / 2;
      path += ` C ${ctrlX} ${curr.y}, ${ctrlX} ${next.y}, ${next.x} ${next.y}`;
    }
    return path;
  }, [coordinates]);

  const curvedAreaPath = useMemo(() => {
    if (coordinates.length === 0) return '';
    const lastX = coordinates[coordinates.length - 1].x;
    const firstX = coordinates[0].x;
    const baselineY = paddingTop + chartH;
    return `${curvedLinePath} L ${lastX} ${baselineY} L ${firstX} ${baselineY} Z`;
  }, [curvedLinePath, coordinates, chartH]);

  // Handle Chart Cursor Movement for Interactive Tooltip
  const handleChartMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const ratio = (clientX - (paddingLeft / svgWidth) * rect.width) / ((chartW / svgWidth) * rect.width);
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const closestIdx = Math.round(clampedRatio * (coordinates.length - 1));
    setHoveredIndex(Math.max(0, Math.min(coordinates.length - 1, closestIdx)));
  };

  const activePoint = hoveredIndex !== null ? coordinates[hoveredIndex] : coordinates[coordinates.length - 1];

  return (
    <div className="w-full bg-transparent flex-grow pb-12">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#1c2432] border border-[#a7c9f8]/40 shadow-2xl text-white animate-fadeSlide">
          <span className="material-symbols-outlined text-[#a7c9f8] text-[22px]">payments</span>
          <div>
            <p className="font-headline font-bold text-xs uppercase tracking-wider text-[#a7c9f8]">{toast.title}</p>
            <p className="text-xs text-slate-200">{toast.msg}</p>
          </div>
        </div>
      )}

      <div className="p-6 lg:p-8 space-y-8 max-w-[1400px]">
        {/* Top Command Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-4 border-b border-black/10">
          <div>
            <span className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-headline">
              REKONSILIASI KEUANGAN STUDIO
            </span>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black uppercase tracking-tight text-neutral-900 font-headline">
              REKAP &amp; PERFORMA STUDIO
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-700 max-w-2xl leading-relaxed">
              Laporan pendapatan keseluruhan, tren transaksi berkala, dan penutupan buku harian kasir studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2.5 rounded-xl bg-[#18212c]/90 hover:bg-[#232d3b] hover:border-[#a7c9f8]/40 text-white border border-white/15 font-headline text-xs font-bold uppercase tracking-wider transition-all duration-200 flex items-center gap-2 cursor-pointer shadow-md backdrop-blur-sm hover:scale-[1.03] active:scale-95 hover:shadow-[0_0_15px_rgba(167,201,248,0.25)]"
            >
              <span className="material-symbols-outlined text-[18px] text-[#9cb4cc]">file_download</span>
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowClosingModal(true)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 font-headline text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-2 shadow-md cursor-pointer hover:scale-[1.03] active:scale-95 hover:shadow-[0_0_25px_rgba(255,255,255,0.45)]"
            >
              <span className="material-symbols-outlined text-[18px]">lock</span>
              <span>{isShiftClosed ? 'Buku Telah Ditutup' : 'Tutup Buku Rekap'}</span>
            </button>
          </div>
        </div>

        {/* General KPI Metric Cards (Abu-Biru Muda Palette, No Top-Right Icon Boxes) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Total Omset */}
          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.2)] group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#a7c9f8]/40 to-transparent pointer-events-none" />
            <div>
              <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#9cb4cc]">
                TOTAL PENDAPATAN (OMSET)
              </span>
            </div>
            <div className="mt-4">
              <span className="font-headline text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight">
                Rp {grandTotal.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-300 font-medium">
              <span>Akumulasi transaksi</span>
              <span className="inline-flex items-center gap-0.5 text-[#a7c9f8] font-bold text-[11px]">
                <span className="material-symbols-outlined text-[14px]">trending_up</span> +18.5%
              </span>
            </div>
          </div>

          {/* Card 2: Total Transaksi Selesai */}
          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.2)] group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <div>
              <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#9cb4cc]">
                TOTAL TRANSAKSI SELESAI
              </span>
            </div>
            <div className="mt-4">
              <span className="font-headline text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight">
                {totalTransactions}{' '}
                <span className="text-xl sm:text-2xl font-bold text-slate-400 font-body">Transaksi</span>
              </span>
            </div>
            <div className="mt-3 text-xs text-slate-300 font-medium">
              Pelanggan terlayani hari ini
            </div>
          </div>

          {/* Card 3: Rata-Rata Transaksi (AOV) */}
          <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.2)] group">
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#a7c9f8]/40 to-transparent pointer-events-none" />
            <div>
              <span className="font-headline text-[10px] font-bold uppercase tracking-wider text-[#9cb4cc]">
                RATA-RATA TRANSAKSI
              </span>
            </div>
            <div className="mt-4">
              <span className="font-headline text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight">
                Rp {averageOrderValue.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-300 font-medium">
              <span>Rata-rata belanja per kunjungan</span>
              <span className="text-slate-400 text-[11px] font-mono">
                Target: Rp 95rb
              </span>
            </div>
          </div>
        </div>

        {/* Streamlit-Style Interactive Line Chart Card (Abu-Biru Muda Palette) */}
        <div className="relative rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#a7c9f8]/40 to-transparent pointer-events-none" />

          {/* Chart Header & Streamlit-Style Controls (No Real-Time Sesi Badge) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <h2 className="font-headline text-sm sm:text-base font-black uppercase tracking-wider text-white">
                {currentDataset.title}
              </h2>
              <p className="mt-1 text-xs text-slate-300 font-medium">
                Arahkan kursor pada kurva grafik untuk melihat rincian secara interaktif.
              </p>
            </div>

            {/* Interactive Control Toggles (Abu-biru muda & white theme) */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Metric Toggle */}
              <div className="flex items-center p-1 rounded-xl bg-[#131922] border border-white/10 shadow-inner">
                <button
                  type="button"
                  onClick={() => setMetricMode('omset')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-headline font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer ${metricMode === 'omset'
                    ? 'bg-white text-neutral-900 shadow-md font-black'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  Omset (Rp)
                </button>
                <button
                  type="button"
                  onClick={() => setMetricMode('trx')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-headline font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer ${metricMode === 'trx'
                    ? 'bg-white text-neutral-900 shadow-md font-black'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  Jumlah Trx
                </button>
              </div>

              {/* Timeframe Filter Tabs */}
              <div className="flex items-center p-1 rounded-xl bg-[#131922] border border-white/10 shadow-inner">
                {[
                  { id: 'today', label: 'Hari Ini' },
                  { id: 'week', label: '7 Hari' },
                  { id: 'month', label: '30 Hari' },
                ].map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => {
                      setTimeframe(tf.id);
                      setHoveredIndex(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-headline font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer ${timeframe === tf.id
                      ? 'bg-white text-neutral-900 shadow-md font-black'
                      : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Chart Display Area */}
          <div className="relative mt-6 w-full select-none">
            {/* Streamlit Floating Inspector Tooltip (Clean header, no 0 Trx badge) */}
            {activePoint && (
              <div
                className="absolute z-20 pointer-events-none transition-all duration-150 ease-out flex flex-col gap-1 p-3 rounded-xl bg-[#0d141e]/95 border border-[#a7c9f8]/40 shadow-[0_8px_30px_rgba(0,0,0,0.7),0_0_20px_rgba(167,201,248,0.2)] backdrop-blur-md"
                style={{
                  left: `${Math.min(
                    Math.max(activePoint.x - 90, 10),
                    svgWidth - 210
                  )}px`,
                  top: `${Math.max(activePoint.y - 80, 10)}px`,
                  minWidth: '170px',
                }}
              >
                <div className="flex items-center gap-1.5 border-b border-white/10 pb-1.5">
                  <span className="material-symbols-outlined text-[13px] text-[#a7c9f8]">schedule</span>
                  <span className="text-[11px] font-headline font-bold uppercase tracking-wider text-slate-300">
                    {activePoint.label}
                  </span>
                </div>
                <div className="mt-0.5">
                  <span className="text-base font-headline font-black text-white tabular-nums">
                    {metricMode === 'omset'
                      ? `Rp ${activePoint.value.toLocaleString('id-ID')}`
                      : `${activePoint.trx} Transaksi`}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-medium leading-tight">
                  {activePoint.desc}
                </div>
              </div>
            )}

            {/* SVG Canvas with Abu-Biru Muda Palette */}
            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-auto cursor-crosshair overflow-visible"
                onMouseMove={handleChartMouseMove}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <defs>
                  {/* Glowing Area Fill Gradient: Abu-Biru Muda */}
                  <linearGradient id="areaGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a7c9f8" stopOpacity="0.28" />
                    <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                  </linearGradient>

                  {/* Gradient for the Stroke Line: Abu-Biru Muda Metallic */}
                  <linearGradient id="lineGlow" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#9cb4cc" />
                    <stop offset="50%" stopColor="#a7c9f8" />
                    <stop offset="100%" stopColor="#ffffff" />
                  </linearGradient>

                  {/* Filter for subtle line glow */}
                  <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#a7c9f8" floodOpacity="0.5" />
                  </filter>
                </defs>

                {/* Horizontal Guide Grid Lines & Y-Axis Labels */}
                {[0, 0.25, 0.5, 0.75, 1].map((step, idx) => {
                  const lineY = paddingTop + chartH * (1 - step);
                  const labelVal = Math.round(maxVal * step);
                  const formattedLabel =
                    metricMode === 'omset'
                      ? labelVal >= 1000000
                        ? `${(labelVal / 1000000).toFixed(1)}jt`
                        : `${Math.round(labelVal / 1000)}rb`
                      : labelVal;

                  return (
                    <g key={idx}>
                      <line
                        x1={paddingLeft}
                        y1={lineY}
                        x2={paddingLeft + chartW}
                        y2={lineY}
                        stroke="rgba(255,255,255,0.08)"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={paddingLeft - 10}
                        y={lineY + 3.5}
                        fill="#94a3b8"
                        fontSize="9"
                        textAnchor="end"
                        fontFamily="ui-monospace, monospace"
                      >
                        {metricMode === 'omset' ? `Rp ${formattedLabel}` : formattedLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Area Gradient Under Curve */}
                <path d={curvedAreaPath} fill="url(#areaGlow)" />

                {/* The Smooth Bezier Line in Abu-Biru Muda */}
                <path
                  d={curvedLinePath}
                  fill="none"
                  stroke="url(#lineGlow)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#neonGlow)"
                />

                {/* Crosshair Vertical Dash Line when Hovered */}
                {activePoint && (
                  <line
                    x1={activePoint.x}
                    y1={paddingTop}
                    x2={activePoint.x}
                    y2={paddingTop + chartH}
                    stroke="#a7c9f8"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    className="transition-all duration-75"
                  />
                )}

                {/* Data Points / Dots in Abu-Biru Muda */}
                {coordinates.map((pt, i) => {
                  const isHovered = hoveredIndex === i;
                  return (
                    <g key={i} className="transition-all duration-150">
                      {/* Active Pulse Halo */}
                      {isHovered && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="11"
                          fill="#a7c9f8"
                          fillOpacity="0.25"
                          className="animate-ping"
                        />
                      )}

                      {/* Outer Ring */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 6.5 : 4.5}
                        fill="#0f172a"
                        stroke={isHovered ? '#ffffff' : '#a7c9f8'}
                        strokeWidth={isHovered ? 3 : 2}
                        className="transition-all duration-150"
                      />

                      {/* Inner Dot */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 3 : 2}
                        fill={isHovered ? '#a7c9f8' : '#ffffff'}
                      />

                      {/* X-Axis Time / Day Label */}
                      <text
                        x={pt.x}
                        y={paddingTop + chartH + 20}
                        fill={isHovered ? '#ffffff' : '#94a3b8'}
                        fontSize="10"
                        fontWeight={isHovered ? 'bold' : 'normal'}
                        textAnchor="middle"
                        fontFamily="ui-sans-serif, system-ui, sans-serif"
                        className="transition-colors duration-150"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Search Toolbar (No Right Chip) */}
        <div className="relative rounded-2xl p-4 sm:p-5 shadow-xl metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)]">
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-slate-400 text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari transaksi, pelanggan, atau layanan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#131922] text-white text-xs border border-white/10 focus:outline-none focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)] transition-all shadow-inner placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Detailed Transaction Ledger Table (No Status Pembayaran Column, Title without '(10)') */}
        <div className="relative rounded-2xl p-6 shadow-2xl overflow-hidden metallic-glass bg-[#1c2432]/95 border border-white/20 transition-all duration-300 hover:border-[#a7c9f8]/40 hover:shadow-[0_20px_45px_rgba(0,0,0,0.4),0_0_24px_rgba(167,201,248,0.15)] group">
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-headline text-sm font-black uppercase tracking-wider text-white">
              RINCIAN TRANSAKSI HARI INI
            </h2>
            <span className="text-[11px] text-slate-400 font-medium">
              Menampilkan seluruh riwayat pembayaran pelanggan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-headline font-bold uppercase tracking-wider text-[#9cb4cc]">
                  <th className="py-3 px-4 whitespace-nowrap">No. Transaksi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Jam</th>
                  <th className="py-3 px-4">Nama Pelanggan</th>
                  <th className="py-3 px-4">Layanan / Produk</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-white/10 hover:shadow-inner transition-all duration-150 group/row">
                    <td className="py-3.5 px-4 font-headline font-black text-[#a7c9f8] tabular-nums group-hover/row:text-white transition-colors whitespace-nowrap">
                      {t.id}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 tabular-nums font-medium whitespace-nowrap">{t.time} WIB</td>
                    <td className="py-3.5 px-4 font-bold text-white group-hover/row:text-[#a7c9f8] transition-colors">{t.customer}</td>
                    <td className="py-3.5 px-4 text-slate-300">{t.item}</td>
                    <td className="py-3.5 px-4 text-right font-headline font-black text-white tabular-nums text-sm whitespace-nowrap">
                      Rp {t.amount.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Closing Shift Modal (General Financial Reconciliation) */}
      {showClosingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-[#1c2432] border border-white/20 shadow-2xl overflow-hidden animate-fadeSlide">
            <div className="px-6 py-4 bg-[#131922] border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-headline text-sm font-black text-white uppercase">
                  Closing Sesi
                </h3>
                <span className="text-[11px] text-slate-400 uppercase font-headline font-bold">
                  Konfirmasi Total Penerimaan Kasir
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowClosingModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-[#131922] border border-white/10 space-y-2.5 shadow-inner">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 uppercase font-headline font-bold">Total Transaksi Selesai:</span>
                  <span className="font-headline text-white font-semibold tabular-nums">{totalTransactions} Transaksi</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 uppercase font-headline font-bold">Rata-Rata Nilai Transaksi:</span>
                  <span className="font-headline text-white font-bold tabular-nums">
                    Rp {averageOrderValue.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between items-center text-sm">
                  <span className="text-[#a7c9f8] font-headline font-black uppercase tracking-wider text-xs">
                    Total Omset Masuk Sistem:
                  </span>
                  <span className="font-headline font-black text-white tabular-nums text-base">
                    Rp {grandTotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-headline text-xs font-bold uppercase tracking-wider text-white">
                  Total Penerimaan Kasir
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 font-headline text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="text"
                    value={actualConfirmed}
                    onChange={(e) => setActualConfirmed(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#131922] border border-white/10 font-headline font-black text-base text-white focus:outline-none focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)] transition-all tabular-nums"
                  />
                </div>
                <span className="text-[11px] text-[#a7c9f8] flex items-center gap-1 font-medium">
                  Total penerimaan seimbang dengan data sistem.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="block font-headline text-xs font-bold uppercase tracking-wider text-slate-400">
                  Catatan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  placeholder="Tuliskan catatan rekonsiliasi kasir bila terdapat keterangan khusus"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#131922] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#a7c9f8] focus:ring-2 focus:ring-[#a7c9f8]/30 focus:shadow-[0_0_15px_rgba(167,201,248,0.2)] transition-all resize-none"
                ></textarea>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#131922] border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClosingModal(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-headline font-bold uppercase text-[11px] cursor-pointer hover:scale-105 active:scale-95 transition-all"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleClosingShift}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-neutral-900 transition-all duration-200 text-xs font-headline font-black uppercase tracking-wider shadow-md cursor-pointer hover:scale-[1.03] active:scale-95 hover:shadow-[0_0_25px_rgba(255,255,255,0.45)]"
              >
                <span className="material-symbols-outlined text-[16px]">lock</span>
                <span>Kunci Rekap</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
