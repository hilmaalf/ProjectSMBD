// Penyimpanan akun lokal (localStorage) & jembatan ke Backend API
// Mendukung pengujian frontend mandiri dan integrasi penuh dengan Express backend.

export const DEFAULT_USERS = [
    {
        fullName: 'Budi Santoso',
        phone: '081234567890',
        email: 'budi@gmail.com',
        password: 'password123',
        role: 'User',
    },
    {
        fullName: 'Mas Fahmi',
        phone: '081298765432',
        email: 'admin@studiocukur.com',
        password: 'password123',
        role: 'Admin',
    },
    {
        fullName: 'Mahasiswa SuperAdmin',
        phone: '081211112222',
        email: 'mahasiswa@superadmin.id',
        password: 'B1saDig4ntiIn1',
        role: 'SuperAdmin',
    },
];

const STORAGE_KEY = 'studio_cukur_users';
const CURRENT_USER_KEY = 'studio_cukur_active_user';

export function getRegisteredUsers() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
            return DEFAULT_USERS;
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS;
    } catch {
        return DEFAULT_USERS;
    }
}

export function saveRegisteredUser(user) {
    const users = getRegisteredUsers();
    const normalized = {
        ...user,
        email: user.email.trim().toLowerCase(),
        role: user.role || 'User',
    };
    users.push(normalized);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    return normalized;
}

export function findUserByEmail(email) {
    if (!email) return null;
    const users = getRegisteredUsers();
    const cleanEmail = email.trim().toLowerCase();
    return users.find((u) => u.email.toLowerCase() === cleanEmail) || null;
}

export function findUserByPhone(phone) {
    if (!phone) return null;
    const users = getRegisteredUsers();
    const cleanPhone = phone.trim();
    return users.find((u) => u.phone === cleanPhone) || null;
}

export function setActiveUser(user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

export function getActiveUser() {
    try {
        const raw = localStorage.getItem(CURRENT_USER_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
            const fullName = parsed.fullName || parsed.full_name || parsed.name || (parsed.email ? parsed.email.split('@')[0] : 'Hilma Al');
            return {
                ...parsed,
                fullName,
                email: parsed.email || '',
                phone: parsed.phone || parsed.no_whatsapp || '',
                role: parsed.role || (parsed.email?.toLowerCase().includes('admin') ? 'Admin' : 'User'),
            };
        }
        return null;
    } catch {
        return null;
    }
}

export function clearActiveUser() {
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem('token');
}
