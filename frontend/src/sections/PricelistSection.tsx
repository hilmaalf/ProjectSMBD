import { useState, useEffect } from 'react'
import api from '../services/api'
import Section from '../components/Section'
import Reveal from '../components/Reveal'
import LayananCard from '../components/LayananCard'
import { kategori as defaultKategori } from '../data/pricelist'

export default function PricelistSection() {
    const [categories, setCategories] = useState(defaultKategori)

    useEffect(() => {
        api.get('/treatments')
            .then((res) => {
                const items = res.data?.data
                if (Array.isArray(items) && items.length > 0) {
                    const grouped = {}
                    items.forEach((item) => {
                        const nameUpper = (item.nama_treatment || '').toUpperCase()
                        let cat = 'OTHER SERVICES'
                        if (nameUpper.includes('KERATIN')) {
                            cat = 'KERATIN SERVICE'
                        } else if (nameUpper.includes('PERM')) {
                            cat = 'PERM SERVICE'
                        } else if (nameUpper.includes('HAIRCUT') || nameUpper.includes('POTONG') || nameUpper.includes('CUKUR')) {
                            cat = 'HAIRCUT'
                        }

                        if (!grouped[cat]) grouped[cat] = []
                        grouped[cat].push({
                            nama: item.nama_treatment,
                            harga: item.harga >= 1000 ? `${Math.round(item.harga / 1000)}K` : `Rp ${item.harga}`,
                            durasi: `${item.durasi} menit`,
                            deskripsi: item.deskripsi,
                        })
                    })

                    const result = Object.keys(grouped).map((catName) => ({
                        nama: catName,
                        layanan: grouped[catName],
                    }))
                    setCategories(result)
                }
            })
            .catch(() => {})
    }, [])

    return (
        <Section id="pricelist">
            <div className="space-y-4 sm:space-y-6">
                <Reveal className="flex flex-col justify-between gap-3 sm:gap-4 md:flex-row md:items-end">
                    <div>
                        <span className="block text-[11px] sm:text-xs font-bold uppercase tracking-widest text-slate-600">
                            SERVICES &amp; MENU
                        </span>
                        <h2 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-neutral-900">
                            PRICELIST - STUDIO CUKUR 2026
                        </h2>
                        <p className="mt-1 text-xs font-medium text-slate-700 sm:text-sm">
                            Pembayaran cash/QRIS langsung di studio
                        </p>
                    </div>
                    <span className="metallic-glass inline-flex items-center self-start rounded-full px-3.5 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-slate-300 md:self-auto">
                        Private Room Hairdo Experience
                    </span>
                </Reveal>

                <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
                    {categories.map((k, i) => {
                        const isScrollable = k.layanan.length > 2; // Khusus PERM SERVICE (5 layanan)

                        return (
                            <Reveal key={k.nama} delay={i * 100} className="h-full">
                                <div className="metallic-glass flex h-full flex-col justify-between space-y-4 sm:space-y-6 rounded-xl sm:rounded-2xl p-4 sm:p-6">
                                    <div className="space-y-3 sm:space-y-4 flex-grow">
                                        <div className="flex items-center justify-between border-b border-white/10 pb-1">
                                            <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">■ {k.nama}</h3>
                                            <span className="rounded-md bg-black/45 border border-white/15 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-100 shadow-xs">
                                                {k.layanan.length} LAYANAN
                                            </span>
                                        </div>

                                        <div
                                            className={`space-y-2 sm:space-y-2.5 ${
                                                isScrollable
                                                    ? 'max-h-[300px] sm:max-h-[355px] overflow-y-auto p-1.5 sm:p-2 pr-2 sm:pr-2.5 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.25)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-black/20 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/25 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/45'
                                                    : ''
                                            }`}
                                        >
                                            {k.layanan.map((l) => (
                                                <LayananCard key={l.nama} {...l} compact={isScrollable} />
                                            ))}
                                        </div>
                                    </div>
                                    {k.catatan && (
                                        <p className="flex items-center gap-2 border-t border-white/10 pt-2 text-[11px] sm:text-xs font-medium text-slate-300">
                                            <span className="font-bold text-blue-400">✓</span> {k.catatan}
                                        </p>
                                    )}
                                </div>
                            </Reveal>
                        );
                    })}
                </div>

                {/* Baris Tombol Lihat Antrean (RATA KIRI) tanpa badge */}
                <Reveal delay={150} className="pt-2">
                    <a
                        href="#antrean"
                        className="inline-flex items-center gap-2.5 rounded-full px-6 py-2.5 bg-[#18212c]/95 hover:bg-[#202b3a] border border-white/20 hover:border-blue-400/50 text-xs font-bold uppercase tracking-widest text-slate-200 hover:text-white shadow-md hover:shadow-[0_4px_20px_rgba(73,156,245,0.25)] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                    >
                        <span>Lihat Antrean</span>
                        <span className="animate-bounce motion-reduce:animate-none">↓</span>
                    </a>
                </Reveal>
            </div>
        </Section>
    )
}
