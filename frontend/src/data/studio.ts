export interface StudioConfig {
    nama: string;
    owner: string;
    tagline: string;
    kota: string;
    hariBuka: string;
    hariBukaIndex: number[];
    jamBuka: string;
    jamTutup: string;
    pembayaran: string;
    whatsapp: string;
    whatsappDisplay: string;
    alamat: string;
    mapsUrl: string;
    foto: string;
}

export const studio: StudioConfig = {
    nama: 'STUDIO CUKUR',
    owner: 'Mas Fahmi',
    tagline: 'BARBER AND SHOP',
    kota: 'BOYOLALI',
    hariBuka: 'Rabu - Sabtu',
    hariBukaIndex: [3, 4, 5, 6], // 0 = Minggu ... 6 = Sabtu
    jamBuka: '08.00',
    jamTutup: '12.30',
    pembayaran: 'Tunai & QRIS (Di Kasir Studio)',
    whatsapp: '6281548340065', // Kontak WhatsApp Mas Fahmi (+62 815-4834-0065)
    whatsappDisplay: '+62 815-4834-0065',
    alamat: 'Jl. Pandanaran No. 45, Boyolali Kota, Jawa Tengah 57311',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Studio+Cukur+Boyolali',
    foto: '', // taruh foto di public/foto-studio.jpg lalu isi '/foto-studio.jpg'
};
