// Local storage keys for studio operational state
const QUEUE_CLOSED_KEY = 'studio_queue_closed';
const QUEUE_CLOSED_REASON_KEY = 'studio_queue_closed_reason';

/**
 * Mendapatkan status apakah penerimaan antrean sedang ditutup/ditangguhkan oleh admin.
 * @returns {boolean} true jika tutup dinyalakan (ditangguhkan), false jika buka normal
 */
export function getStudioQueueClosed() {
  try {
    const raw = localStorage.getItem(QUEUE_CLOSED_KEY);
    return raw !== null ? JSON.parse(raw) : false;
  } catch {
    return false;
  }
}

/**
 * Mendapatkan alasan penutupan antrean jika ada.
 * @returns {string}
 */
export function getStudioQueueClosedReason() {
  try {
    return localStorage.getItem(QUEUE_CLOSED_REASON_KEY) || 'Studio penuh atau sedang istirahat operasional';
  } catch {
    return 'Studio penuh atau sedang istirahat operasional';
  }
}

/**
 * Menyimpan status penutupan antrean dari admin dan menyebarkan event ke seluruh komponen.
 * @param {boolean} isClosed - true untuk menutup, false untuk membuka kembali
 * @param {string} reason - alasan penutupan
 */
export function setStudioQueueClosed(isClosed, reason = 'Studio penuh atau sedang istirahat operasional') {
  try {
    localStorage.setItem(QUEUE_CLOSED_KEY, JSON.stringify(isClosed));
    if (reason) {
      localStorage.setItem(QUEUE_CLOSED_REASON_KEY, reason);
    }
    // Dispatch custom event untuk update real-time di tab yang sama
    window.dispatchEvent(
      new CustomEvent('studio-queue-closed-change', {
        detail: { isClosed, reason },
      })
    );
  } catch {
    // Abaikan jika localStorage dibatasi
  }
}

/**
 * Hook/listener helper untuk memantau perubahan status penutupan studio secara real-time.
 * @param {function(boolean, string): void} callback
 * @returns {function(): void} unsubscribe function
 */
export function subscribeStudioQueueStatus(callback) {
  const handler = (e) => {
    const isClosed = e?.detail?.isClosed ?? getStudioQueueClosed();
    const reason = e?.detail?.reason ?? getStudioQueueClosedReason();
    callback(isClosed, reason);
  };

  const storageHandler = (e) => {
    if (e.key === QUEUE_CLOSED_KEY || e.key === QUEUE_CLOSED_REASON_KEY) {
      callback(getStudioQueueClosed(), getStudioQueueClosedReason());
    }
  };

  window.addEventListener('studio-queue-closed-change', handler);
  window.addEventListener('storage', storageHandler);

  return () => {
    window.removeEventListener('studio-queue-closed-change', handler);
    window.removeEventListener('storage', storageHandler);
  };
}
