import { studio } from '../data/studio';

function keMenit(jam: string): number {
    const [j, m] = jam.split('.').map(Number);
    return j * 60 + m;
}

// true kalau sekarang hari buka dan jamnya di antara jam buka dan tutup
export function cekBuka(sekarang: Date = new Date()): boolean {
    const menitIni = sekarang.getHours() * 60 + sekarang.getMinutes();
    return (
        studio.hariBukaIndex.includes(sekarang.getDay()) &&
        menitIni >= keMenit(studio.jamBuka) &&
        menitIni < keMenit(studio.jamTutup)
    );
}

