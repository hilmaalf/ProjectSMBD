import Section from '../components/Section'
import Reveal from '../components/Reveal'
import Footer from '../components/Footer'
import { ClockIcon, CardIcon, WhatsAppIcon, ExternalIcon, StorePinIcon } from '../components/Icons'
import { studio } from '../data/studio'

export default function AboutSection() {
    return (
        <Section id="info" footer={<Footer />}>
            <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12">
                <Reveal className="space-y-3.5 sm:space-y-4 lg:col-span-7">
                    <span className="block text-[11px] sm:text-xs font-bold uppercase tracking-widest text-slate-600">MORE OF</span>
                    <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-neutral-900">
                        {studio.nama}
                    </h2>
                    <p className="max-w-xl text-xs sm:text-base leading-relaxed text-slate-700">
                        Terletak di pusat kota Boyolali dengan fasilitas lengkap. Kami mengutamakan kenyamanan pelanggan.
                    </p>

                    <div className="space-y-2 sm:space-y-2.5 pt-1 sm:pt-2 text-xs sm:text-base font-medium text-slate-800">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            <ClockIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-slate-700" />
                            <span>Buka {studio.hariBuka}: {studio.jamBuka} - {studio.jamTutup} WIB</span>
                        </div>
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            <CardIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-slate-700" />
                            <span>Metode Pembayaran: {studio.pembayaran}</span>
                        </div>
                        <div className="pt-2 sm:pt-3">
                            <a
                                href={`https://wa.me/${studio.whatsapp}?text=Halo%20Mas%20Fahmi%20Studio%20Cukur,%20saya%20ingin%20tanya%20jadwal%20dan%20layanan`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 sm:gap-2.5 rounded-xl bg-[#0b7a4b] hover:bg-[#0c8a55] px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg hover:shadow-[0_8px_25px_rgba(11,122,75,0.4)] transition-all duration-200 hover:scale-105 active:scale-95 sm:text-sm cursor-pointer"
                            >
                                <WhatsAppIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                                <span>+62 815-4834-0065 (Fahmi)</span>
                            </a>
                        </div>
                    </div>
                </Reveal>

                <Reveal delay={100} className="lg:col-span-5">
                    <div className="group relative flex min-h-[200px] sm:min-h-[240px] items-center justify-center overflow-hidden rounded-xl sm:rounded-2xl border border-white/15 bg-[#161d27]/90 p-4 sm:p-6 text-center shadow-2xl backdrop-blur-md transition-all duration-300 hover:border-slate-300/40 hover:scale-[1.02] hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(0,0,0,0.5)]">
                        <div
                            className="absolute inset-0 bg-cover bg-center opacity-40 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
                            style={{
                                backgroundImage: studio.foto ? `url(${studio.foto})` : 'none',
                                filter: 'brightness(0.65) contrast(1.1)',
                            }}
                        />
                        <div className="vignette absolute inset-0" />
                        <div className="metallic-glass relative z-10 mx-auto w-full max-w-xs rounded-xl p-4 sm:p-6 transition-all duration-300 hover:shadow-[0_16px_36px_rgba(0,0,0,0.5),0_0_20px_rgba(73,156,245,0.15)] hover:border-blue-400/30">
                            <div className="mx-auto mb-2 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-white">
                                <StorePinIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                            </div>
                            <h4 className="text-xs sm:text-base font-extrabold uppercase tracking-wider text-white">
                                KUNJUNGI STUDIO KAMI
                            </h4>
                            <p className="mt-1 text-[11px] sm:text-xs text-slate-300">{studio.alamat}</p>
                            <div className="flex justify-center pt-3 sm:pt-4">
                                <a
                                    href={studio.mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 px-4 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-neutral-900 shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                                >
                                    <span>BUKA GOOGLE MAPS</span>
                                    <ExternalIcon className="h-3.5 w-3.5" />
                                </a>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>
        </Section>
    )
}
