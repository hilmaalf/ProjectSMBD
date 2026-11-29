import { useState, useEffect } from 'react'
import api from '../services/api'
import Section from '../components/Section'
import Reveal from '../components/Reveal'
import { PinIcon } from '../components/Icons'
import { studio } from '../data/studio'
import { antrean } from '../data/antrean'
import { cekBuka } from '../lib/jam'
import { getStudioQueueClosed, subscribeStudioQueueStatus } from '../utils/studioStorage'

export default function HeroSection() {
    const buka = cekBuka()
    const defaultServing = antrean.find((a) => a.status === 'dilayani')
    const defaultSisa = antrean.filter((a) => a.status === 'menunggu').length

    const [sedangDilayani, setSedangDilayani] = useState<any>(defaultServing)
    const [sisa, setSisa] = useState(defaultSisa)
    const [isQueueClosed, setIsQueueClosed] = useState(getStudioQueueClosed)

    useEffect(() => {
        return subscribeStudioQueueStatus((isClosed) => {
            setIsQueueClosed(isClosed)
        })
    }, [])

    useEffect(() => {
        api.get('/queues/live')
            .then((res) => {
                const items = res.data?.data
                if (Array.isArray(items) && items.length > 0) {
                    const active = items.find((a) => String(a.status).toLowerCase() === 'dilayani')
                    const waiting = items.filter((a) => String(a.status).toLowerCase() === 'menunggu').length
                    if (active) {
                        setSedangDilayani({
                            token: active.nomor || `Q-${active.blok}`,
                            layanan: active.treatment || 'Layanan Studio',
                        })
                    } else {
                        setSedangDilayani(null)
                    }
                    setSisa(waiting)
                }
            })
            .catch(() => { })
    }, [])

    return (
        <Section id="beranda">
            <div className="max-w-2xl space-y-4 sm:space-y-6">
                <Reveal className="space-y-4 sm:space-y-6">
                    {/* Status Lokasi dan Jam Operasional */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#25303d]/85 backdrop-blur-sm px-3 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white/90 shadow-sm">
                            <PinIcon className="h-3.5 w-3.5 text-blue-400" />
                            <span>{studio.kota}</span>
                        </div>
                        {isQueueClosed ? (
                            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-950/80 backdrop-blur-sm px-3.5 sm:px-4 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse">
                                <span className="h-2 sm:h-2.5 w-2 sm:w-2.5 rounded-full bg-rose-400 shadow-[0_0_8px_#f43f5e]" />
                                <span>ANTREAN DITUTUP SEMENTARA</span>
                            </div>
                        ) : (
                            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#313f50]/90 backdrop-blur-sm px-3.5 sm:px-4 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-white shadow-inner">
                                <span className={`live-dot h-2 sm:h-2.5 w-2 sm:w-2.5 rounded-full ${buka ? 'bg-[#499cf5]' : 'bg-slate-400'}`} />
                                <span>
                                    {buka ? 'BUKA' : 'TUTUP'} ({studio.jamBuka} - {studio.jamTutup} WIB)
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Headline */}
                    <div className="space-y-1 sm:space-y-1.5">
                        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-neutral-900 leading-[0.95]">
                            {studio.nama}
                        </h1>
                        <p className="text-xs sm:text-base font-black uppercase tracking-[0.2em] sm:tracking-[0.25em] text-[#334155]">
                            {studio.tagline}
                        </p>
                    </div>

                    {/* Deskripsi */}
                    <p className="max-w-xl text-xs sm:text-base leading-relaxed text-slate-800 font-medium">
                        Studio Cukur Boyolali menghadirkan layanan hairdo secara private. Ambil nomor digital Anda dan pantau antrean secara real-time dari mana saja tanpa menunggu lama.
                    </p>

                    {/* Live Status Card */}
                    <div className="metallic-glass w-full max-w-xl rounded-xl sm:rounded-2xl p-3.5 sm:p-6 text-white transition-all duration-300 hover:scale-[1.01] hover:border-blue-400/40 hover:shadow-[0_16px_40px_rgba(0,0,0,0.35),0_0_24px_rgba(73,156,245,0.2)] group">
                        {isQueueClosed && (
                            <div className="mb-2 sm:mb-2.5 flex items-center gap-2 rounded-lg bg-rose-500/15 border border-rose-400/30 px-2.5 sm:px-3 py-1 sm:py-1.5 text-rose-200">
                                <span className="material-symbols-outlined text-sm sm:text-base text-rose-400 shrink-0">info</span>
                                <span className="font-semibold text-[10px] sm:text-xs">
                                    Penerimaan nomor antrean baru sedang ditangguhkan sementara (Studio Penuh / Istirahat).
                                </span>
                            </div>
                        )}
                        <div className="grid grid-cols-12 items-center gap-2 sm:gap-5">
                            <div className="col-span-7 space-y-0.5 sm:space-y-1">
                                <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-300">
                                    <span className="live-dot h-1.5 sm:h-2 w-1.5 sm:w-2 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa] animate-pulse" />
                                    <span>SEDANG DILAYANI</span>
                                </div>
                                <div className="pt-0.5 text-2xl sm:text-5xl font-extrabold tracking-tight group-hover:text-blue-300 transition-colors tabular-nums">
                                    {sedangDilayani?.token ?? '—'}
                                </div>
                                <div className="text-[11px] sm:text-sm font-medium text-slate-300 truncate">
                                    {sedangDilayani?.layanan ?? 'Belum ada yang dilayani'}
                                </div>
                            </div>
                            <div className="col-span-1 mx-auto h-10 sm:h-16 border-r border-white/15" />
                            <div className="col-span-4 flex flex-col justify-center text-right">
                                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-300">
                                    SISA ANTREAN
                                </span>
                                <div className="mt-0.5 text-lg sm:text-3xl font-bold tracking-tight tabular-nums">{sisa} Orang</div>
                            </div>
                        </div>
                    </div>

                    {/* Tombol Aksi */}
                    <div className="pt-1">
                        <a
                            href="#pricelist"
                            className="inline-flex w-fit items-center gap-2 sm:gap-2.5 rounded-full px-5 sm:px-6 py-2 sm:py-2.5 bg-[#18212c]/95 hover:bg-[#202b3a] border border-white/15 hover:border-blue-400/40 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-slate-200 hover:text-white shadow-md hover:shadow-[0_4px_20px_rgba(73,156,245,0.25)] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                        >
                            <span>Lihat Pricelist</span>
                            <span className="animate-bounce motion-reduce:animate-none">↓</span>
                        </a>
                    </div>
                </Reveal>
            </div>
        </Section>
    )
}
