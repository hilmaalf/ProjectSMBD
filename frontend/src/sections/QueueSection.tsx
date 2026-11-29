import { useState, useEffect } from 'react'
import api from '../services/api'
import Section from '../components/Section'
import Reveal from '../components/Reveal'
import { antrean as fallbackAntrean } from '../data/antrean'
import { getStudioQueueClosed, subscribeStudioQueueStatus } from '../utils/studioStorage'

const badge = {
    dilayani: ['SEDANG DILAYANI', 'bg-white font-extrabold text-neutral-900 shadow-sm'],
    dipanggil: ['DIPANGGIL', 'bg-blue-400 font-bold text-neutral-900'],
    menunggu: ['MENUNGGU', 'border border-white/10 bg-[#3d4b5c] font-semibold text-slate-200'],
    skip: ['DILEWATI', 'border border-white/10 font-semibold text-slate-400'],
    selesai: ['SELESAI', 'border border-white/10 bg-emerald-700/80 font-semibold text-emerald-100'],
    batal: ['BATAL', 'border border-white/10 bg-rose-900/60 font-semibold text-rose-200'],
}

export default function QueueSection({ onBookingClick }) {
    const [queueList, setQueueList] = useState(fallbackAntrean)
    const [isLive, setIsLive] = useState(false)
    const [isQueueClosed, setIsQueueClosed] = useState(getStudioQueueClosed)

    useEffect(() => {
        return subscribeStudioQueueStatus((isClosed) => {
            setIsQueueClosed(isClosed)
        })
    }, [])

    useEffect(() => {
        let isMounted = true

        const fetchLiveQueue = async () => {
            try {
                const res = await api.get('/queues/live')
                if (!isMounted) return
                const items = res.data?.data
                if (Array.isArray(items) && items.length > 0) {
                    const mapped = items.map((q) => ({
                        token: q.nomor || `Q-${q.blok}`,
                        nama: q.nama || 'Pelanggan',
                        layanan: q.treatment || 'Layanan Studio',
                        status: String(q.status || 'menunggu').toLowerCase(),
                    }))
                    setQueueList(mapped)
                    setIsLive(true)
                }
            } catch {
                // Tetap gunakan fallback data jika backend belum ada antrean
            }
        }

        fetchLiveQueue()
        const interval = setInterval(fetchLiveQueue, 10000)
        return () => {
            isMounted = false
            clearInterval(interval)
        }
    }, [])

    return (
        <Section id="antrean">
            <div className="space-y-3 sm:space-y-4">
                <Reveal className="flex flex-col justify-between gap-2.5 sm:gap-3 sm:flex-row sm:items-end">
                    <div>
                        <span className="block text-[11px] sm:text-xs font-bold uppercase tracking-widest text-slate-600">
                            ANTREAN REAL-TIME
                        </span>
                        <h2 className="text-xl sm:text-3xl font-extrabold uppercase tracking-tight text-neutral-900">
                            DAFTAR ANTREAN HARI INI
                        </h2>
                    </div>
                    {isQueueClosed ? (
                        <div className="inline-flex items-center gap-1.5 sm:gap-2 self-start rounded-full bg-rose-950/80 backdrop-blur-sm border border-rose-400/40 px-3 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.3)] sm:self-auto">
                            <span className="live-dot h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_#f43f5e] animate-pulse" />
                            <span>PENERIMAAN DITANGGUHKAN</span>
                        </div>
                    ) : (
                        <div className="inline-flex items-center gap-1.5 sm:gap-2 self-start rounded-full bg-[#161e29]/90 backdrop-blur-sm border border-white/15 px-3 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-white shadow-md sm:self-auto">
                            <span className="live-dot h-2 w-2 rounded-full bg-blue-400" />
                            <span>{isLive ? 'DATABASE LIVE AKTIF' : 'UPDATE OTOMATIS AKTIF'}</span>
                        </div>
                    )}
                </Reveal>

                {isQueueClosed && (
                    <Reveal delay={50}>
                        <div className="flex items-center gap-3 p-3 sm:p-3.5 rounded-xl bg-[#201518]/90 border border-rose-500/35 text-rose-200 text-xs shadow-md backdrop-blur-sm">
                            <span className="material-symbols-outlined text-rose-400 text-lg sm:text-xl shrink-0 animate-pulse">pause_circle</span>
                            <div>
                                <span className="font-headline font-bold uppercase tracking-wider text-rose-300 block sm:inline mr-1.5">
                                    Penerimaan Antrean Ditutup Sementara:
                                </span>
                                <span className="text-slate-300 text-[11px] sm:text-xs">
                                    Studio sedang penuh atau dalam masa istirahat operasional. Antrean yang sudah terdaftar tetap dilayani sesuai urutan.
                                </span>
                            </div>
                        </div>
                    </Reveal>
                )}

                <Reveal delay={100}>
                    {/* Kanvas antrean dengan ukuran proporsional */}
                    <div className="metallic-glass relative flex h-[320px] sm:h-[380px] flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-white/15 shadow-xl transition-all duration-300 hover:border-blue-400/30 hover:shadow-[0_16px_40px_rgba(0,0,0,0.4),0_0_24px_rgba(73,156,245,0.15)]">
                        {/* Specular hairline highlight */}
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

                        {/* Scrollable table viewport dengan custom scrollbar */}
                        <div className="custom-scrollbar w-full flex-1 overflow-x-auto overflow-y-auto">
                            <table className="w-full border-collapse text-left text-xs sm:text-sm">
                                <thead className="sticky top-0 z-10 border-b border-white/10 bg-[#161e29]/95 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur-md shadow-sm">
                                    <tr>
                                        <th className="px-3.5 sm:px-6 py-2.5 sm:py-3.5" scope="col">NO. TOKEN</th>
                                        <th className="px-3.5 sm:px-6 py-2.5 sm:py-3.5" scope="col">NAMA PELANGGAN</th>
                                        <th className="px-3.5 sm:px-6 py-2.5 sm:py-3.5" scope="col">LAYANAN</th>
                                        <th className="px-3.5 sm:px-6 py-2.5 sm:py-3.5" scope="col">STATUS</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-slate-200">
                                    {queueList.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="h-[240px] sm:h-[280px] p-0 text-center">
                                                <div className="flex h-full flex-col items-center justify-center py-6 sm:py-8 text-slate-400">
                                                    <div className="mb-2.5 sm:mb-3 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl sm:rounded-2xl border border-white/10 bg-white/5 text-slate-300 shadow-inner">
                                                        <span className="material-symbols-outlined text-2xl sm:text-3xl">event_seat</span>
                                                    </div>
                                                    <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                                                        Antrean Sedang Kosong
                                                    </span>
                                                    <p className="mt-1 max-w-sm px-4 text-[11px] sm:text-xs leading-relaxed text-slate-400">
                                                        Saat ini belum ada pelanggan yang mengantre. Silakan booking slot pangkas atau langsung datang ke studio.
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        queueList.map((a) => {
                                            const [label, kelas] = badge[a.status] ?? badge.menunggu
                                            return (
                                                <tr
                                                    key={a.token}
                                                    className={`transition-all duration-200 hover:bg-white/[0.08] hover:border-l-4 hover:border-l-blue-400 group cursor-default ${a.status === 'dilayani' ? 'bg-white/[0.04]' : ''}`}
                                                >
                                                    <td className="px-3.5 sm:px-6 py-2.5 sm:py-3.5 text-sm sm:text-base font-bold tracking-wide text-white group-hover:text-blue-300 transition-colors tabular-nums">{a.token}</td>
                                                    <td className="px-3.5 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-sm font-medium text-white">{a.nama}</td>
                                                    <td className="px-3.5 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-sm text-slate-300">{a.layanan}</td>
                                                    <td className="px-3.5 sm:px-6 py-2.5 sm:py-3.5">
                                                        <span className={`inline-block rounded px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-[11px] uppercase tracking-wider shadow-sm group-hover:scale-105 transition-transform ${kelas}`}>
                                                            {label}
                                                        </span>
                                                    </td>
                                                </tr>
                                            )
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </Reveal>

                {/* Tombol Aksi: About Us (Kiri) dan Booking Sekarang sesuai Color Palette Metallic (Kanan) */}
                <Reveal delay={150}>
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                        <a
                            href="#info"
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-5 py-2.5 bg-[#18212c]/90 hover:bg-[#202b3a] border border-white/15 hover:border-blue-400/40 text-xs font-bold uppercase tracking-widest text-slate-200 hover:text-white shadow-md hover:shadow-[0_4px_20px_rgba(73,156,245,0.25)] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                        >
                            <span>About Us</span>
                            <span className="animate-bounce motion-reduce:animate-none">↓</span>
                        </a>

                        {/* Booking Sekarang diselaraskan ke color palette dark metallic glass & aksen studio */}
                        <button
                            type="button"
                            onClick={onBookingClick}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-white border border-white/20 bg-[#18212c]/95 hover:bg-[#202b3a] hover:border-blue-400/50 shadow-md hover:shadow-[0_4px_20px_rgba(73,156,245,0.3)] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                        >
                            <span className="material-symbols-outlined text-[17px] text-[#a7c9f8]">calendar_month</span>
                            <span>Booking Sekarang</span>
                            <span className="material-symbols-outlined text-[16px] text-[#a7c9f8]">arrow_forward</span>
                        </button>
                    </div>
                </Reveal>
            </div>
        </Section>
    )
}
