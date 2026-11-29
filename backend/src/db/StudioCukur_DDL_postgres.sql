-- =====================================================================
-- StudioCukur : DDL PostgreSQL (hasil konversi dari SQL Server)
-- Database dibuat oleh Docker (POSTGRES_DB), jadi tidak ada CREATE DATABASE.
-- Jalankan seluruh file sebagai script (DBeaver: Alt+X).
--
-- Kalau sebelumnya sudah ada tabel percobaan (users/treatments/queues
-- versi lama), hapus dulu. HATI-HATI: data ikut hilang.
--   DROP TABLE IF EXISTS queues, treatments, users CASCADE;
-- =====================================================================

-- ---------------------------------------------------------------------
-- HELPER: waktu sekarang dalam WIB (server Docker biasanya UTC).
-- Dipakai sebagai pengganti SYSDATETIME() / GETDATE().
-- ---------------------------------------------------------------------
CREATE FUNCTION now_wib() RETURNS timestamp(0)
LANGUAGE sql STABLE AS $$
    SELECT (now() AT TIME ZONE 'Asia/Jakarta')::timestamp(0);
$$;

-- Dibutuhkan untuk aturan 'satu blok satu orang' (exclusion constraint) di tabel bookings
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- AKUN (3 role)
CREATE TABLE super_admin (
    super_admin_id UUID         NOT NULL DEFAULT gen_random_uuid(),
    full_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(100) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    role           VARCHAR(20)  NOT NULL DEFAULT 'SuperAdmin',
    lock_until     TIMESTAMP(0) NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login     TIMESTAMP(0) NULL,
    CONSTRAINT PK_super_admin PRIMARY KEY (super_admin_id),
    CONSTRAINT CK_super_admin_role CHECK (role = 'SuperAdmin')
);
CREATE UNIQUE INDEX uq_super_admin_email ON super_admin (email);

CREATE TABLE admin (
    admin_id              UUID         NOT NULL DEFAULT gen_random_uuid(),
    username              VARCHAR(50)  NOT NULL,
    full_name             VARCHAR(100) NOT NULL,
    email                 VARCHAR(100) NOT NULL,
    no_whatsapp           VARCHAR(15)  NOT NULL,
    password_hash         VARCHAR(255) NOT NULL,
    role                  VARCHAR(20)  NOT NULL DEFAULT 'Admin',
    failed_login_attempts INT          NOT NULL DEFAULT 0,
    lock_until            TIMESTAMP(0) NULL,
    is_active             BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login            TIMESTAMP(0) NULL,
    created_at            TIMESTAMP(0) NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_admin PRIMARY KEY (admin_id),
    CONSTRAINT CK_admin_role CHECK (role = 'Admin')
);
CREATE UNIQUE INDEX uq_admin_email ON admin (email);
CREATE UNIQUE INDEX uq_admin_username ON admin (username);

CREATE TABLE users (                                   -- pelanggan (role User)
    user_id       UUID         NOT NULL DEFAULT gen_random_uuid(),
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(100) NOT NULL,
    no_whatsapp   VARCHAR(15)  NOT NULL,               -- format 62xxxxxxxxxx
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'User',
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,  -- soft delete
    last_login    TIMESTAMP(0) NULL,
    created_at    TIMESTAMP(0) NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_users PRIMARY KEY (user_id),
    CONSTRAINT CK_users_role CHECK (role = 'User'),
    CONSTRAINT CK_users_name CHECK (char_length(full_name) >= 2)
);
CREATE UNIQUE INDEX uq_users_email ON users (email);
CREATE UNIQUE INDEX uq_users_no_whatsapp ON users (no_whatsapp);
CREATE INDEX idx_users_is_active ON users (is_active);
CREATE INDEX idx_users_created_at ON users (created_at);

CREATE TABLE login_attempts (                          -- satu baris per email
    attempt_id       UUID         NOT NULL DEFAULT gen_random_uuid(),
    email            VARCHAR(100) NOT NULL,
    hasil_login      VARCHAR(10)  NOT NULL,
    jumlah_gagal     INT          NOT NULL DEFAULT 0,
    rentang_terkunci TIMESTAMP(0) NULL,                -- terkunci sampai waktu ini (15 menit setelah gagal ke-3)
    waktu_percobaan  TIMESTAMP(0) NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_login_attempts PRIMARY KEY (attempt_id),
    CONSTRAINT CK_login_hasil CHECK (hasil_login IN ('Berhasil','Gagal')),
    CONSTRAINT CK_login_gagal CHECK (jumlah_gagal >= 0)
);
CREATE UNIQUE INDEX uq_login_attempts_email ON login_attempts (email);

CREATE TABLE password_resets (
    reset_id   UUID         NOT NULL DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL,
    token_hash CHAR(64)     NOT NULL,
    expires_at TIMESTAMP(0) NOT NULL,
    used_at    TIMESTAMP(0) NULL,                      -- sekali pakai
    created_at TIMESTAMP(0) NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_password_resets PRIMARY KEY (reset_id),
    CONSTRAINT FK_password_resets_users FOREIGN KEY (user_id) REFERENCES users(user_id)
);
CREATE UNIQUE INDEX uq_password_resets_token_hash ON password_resets (token_hash);

-- LAYANAN DAN OPERASIONAL
CREATE TABLE treatments (
    treatment_id   UUID          NOT NULL DEFAULT gen_random_uuid(),
    nama_treatment VARCHAR(50)   NOT NULL,
    deskripsi      VARCHAR(150)  NOT NULL,
    harga          NUMERIC(10,0) NOT NULL,
    durasi         INT           NOT NULL,             -- menit
    is_active      BOOLEAN       NOT NULL DEFAULT TRUE,-- soft delete
    CONSTRAINT PK_treatments PRIMARY KEY (treatment_id),
    CONSTRAINT CK_treatments_nama CHECK (char_length(nama_treatment) >= 3),
    CONSTRAINT CK_treatments_harga CHECK (harga > 0 AND harga <= 1000000),
    CONSTRAINT CK_treatments_durasi CHECK (durasi BETWEEN 10 AND 180)
);
CREATE UNIQUE INDEX uq_treatments_nama ON treatments (nama_treatment);
CREATE INDEX idx_treatments_is_active ON treatments (is_active);

CREATE TABLE setting_operasional (                     -- satu baris
    setting_id        INT          NOT NULL DEFAULT 1,
    hari_operasional  VARCHAR(20)  NOT NULL,           -- 1=Senin ... 7=Minggu, contoh '1,2,3,4,5,6'
    telegram_chat_id  VARCHAR(20)  NOT NULL,           -- chat id Telegram owner (bisa negatif jika grup)
    jumlah_blok_waktu INT          NOT NULL DEFAULT 6,
    status            VARCHAR(10)  NOT NULL DEFAULT 'Tutup',
    jam_buka          TIME(0)      NOT NULL DEFAULT '08:00',
    jam_tutup         TIME(0)      NOT NULL DEFAULT '12:30',
    tanggal_update    DATE         NOT NULL DEFAULT now_wib()::date,
    waktu_update      TIME(0)      NOT NULL DEFAULT now_wib()::time(0),
    CONSTRAINT PK_setting_operasional PRIMARY KEY (setting_id),
    CONSTRAINT CK_setting_satu_baris CHECK (setting_id = 1),
    CONSTRAINT CK_setting_status CHECK (status IN ('Buka','Tutup')),
    CONSTRAINT CK_setting_jam CHECK (jam_tutup > jam_buka),
    CONSTRAINT CK_setting_blok CHECK (jumlah_blok_waktu > 0)
);
CREATE INDEX idx_setting_hari_operasional ON setting_operasional (hari_operasional);

-- TANGGAL TUTUP: libur nasional, cuti bersama, atau penutupan mendadak (diisi admin).
-- Pada tanggal yang ada di sini tidak ada booking baru. Booking yang sudah ada tidak dibatalkan otomatis.
CREATE TABLE tanggal_tutup (
    tanggal     DATE         NOT NULL,
    jenis       VARCHAR(20)  NOT NULL DEFAULT 'Manual',
    keterangan  VARCHAR(150) NOT NULL,
    dibuat_oleh UUID         NULL,
    created_at  TIMESTAMP(0) NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_tanggal_tutup PRIMARY KEY (tanggal),
    CONSTRAINT CK_tanggal_tutup_jenis CHECK (jenis IN ('Libur Nasional','Cuti Bersama','Manual'))
);

-- ANTREAN: booking per BLOK WAKTU (seperti kursi kereta).
-- 08.00-12.30 dibagi jumlah_blok_waktu (6) = 6 blok x 45 menit.
-- Treatment lebih dari satu blok (maks 180 menit = 4 blok) hanya dipesankan admin.
CREATE TABLE bookings (
    booking_id      UUID          NOT NULL DEFAULT gen_random_uuid(),
    customer_id     UUID          NULL,                 -- NULL untuk walk-in tanpa akun
    nama_walkin     VARCHAR(100)  NULL,
    whatsapp_walkin VARCHAR(15)   NULL,
    treatment_id    UUID          NOT NULL,
    tanggal         DATE          NOT NULL,
    blok_awal       INT           NOT NULL,             -- blok pertama (1 = jam buka)
    jumlah_blok     INT           NOT NULL DEFAULT 1,   -- blok berurutan yang dipakai
    jam_booking     TIME(0)       NOT NULL,             -- jam mulai blok pertama
    queue_number    INT           NOT NULL,             -- nomor tampil (Q-001), sama dengan blok_awal
    queue_order     INT           NOT NULL,             -- urutan dilayani, berpindah ke belakang saat di-skip
    status          VARCHAR(15)   NOT NULL DEFAULT 'Menunggu',
    sumber          VARCHAR(10)   NOT NULL DEFAULT 'Website',
    skip_count      INT           NOT NULL DEFAULT 0,
    harga           NUMERIC(10,0) NOT NULL,
    admin_id        UUID          NULL,                 -- admin yang membuat antrean manual
    called_at       TIMESTAMP(0)  NULL,
    started_at      TIMESTAMP(0)  NULL,
    finished_at     TIMESTAMP(0)  NULL,
    created_at      TIMESTAMP(0)  NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_bookings PRIMARY KEY (booking_id),
    CONSTRAINT FK_bookings_users FOREIGN KEY (customer_id) REFERENCES users(user_id),
    CONSTRAINT FK_bookings_treatments FOREIGN KEY (treatment_id) REFERENCES treatments(treatment_id),
    CONSTRAINT CK_bookings_status CHECK (status IN ('Menunggu','Dipanggil','Dilayani','Selesai','Batal')),
    CONSTRAINT CK_bookings_sumber CHECK (sumber IN ('Website','Barcode','Manual')),
    CONSTRAINT CK_bookings_pemilik CHECK (
        (customer_id IS NOT NULL AND nama_walkin IS NULL AND whatsapp_walkin IS NULL)
        OR (customer_id IS NULL AND nama_walkin IS NOT NULL)),
    CONSTRAINT CK_bookings_blok CHECK (blok_awal >= 1 AND jumlah_blok >= 1 AND queue_number = blok_awal),
    CONSTRAINT CK_bookings_order CHECK (queue_order > 0),
    CONSTRAINT CK_bookings_skip CHECK (skip_count >= 0),
    CONSTRAINT CK_bookings_harga CHECK (harga > 0),
    -- Dua booking aktif pada tanggal yang sama tidak boleh memakai blok yang sama.
    -- Booking berstatus Batal tidak dihitung, jadi blok yang dibatalkan bebas lagi.
    CONSTRAINT EX_bookings_blok_bentrok EXCLUDE USING gist (
        tanggal WITH =,
        int4range(blok_awal, blok_awal + jumlah_blok) WITH &&
    ) WHERE (status <> 'Batal')
);
-- Satu customer hanya boleh punya satu booking aktif per hari
CREATE UNIQUE INDEX uq_bookings_customer_per_hari ON bookings (customer_id, tanggal)
    WHERE customer_id IS NOT NULL AND status <> 'Batal';
CREATE INDEX idx_bookings_tanggal_status ON bookings (tanggal, status);

-- PRODUK & PESANAN
CREATE TABLE products (
    product_id       UUID          NOT NULL DEFAULT gen_random_uuid(),
    nama_barang      VARCHAR(100)  NOT NULL,
    deskripsi_barang VARCHAR(150)  NOT NULL,
    harga_jual       NUMERIC(10,0) NOT NULL,
    stok             INT           NOT NULL DEFAULT 0,
    CONSTRAINT PK_products PRIMARY KEY (product_id),
    CONSTRAINT CK_products_harga CHECK (harga_jual > 0),
    CONSTRAINT CK_products_stok CHECK (stok >= 0)
);
CREATE UNIQUE INDEX uq_products_nama ON products (nama_barang);

CREATE TABLE product_orders (
    order_id     UUID          NOT NULL DEFAULT gen_random_uuid(),
    user_id      UUID          NOT NULL,
    status       VARCHAR(15)   NOT NULL DEFAULT 'Menunggu',
    total_harga  NUMERIC(12,0) NOT NULL,               -- diisi backend dari jumlah subtotal item
    confirmed_by UUID          NULL,                   -- admin yang mengonfirmasi
    confirmed_at TIMESTAMP(0)  NULL,
    created_at   TIMESTAMP(0)  NOT NULL DEFAULT now_wib(),  -- DITAMBAHKAN: di file asli dipakai index tapi kolomnya tidak ada
    CONSTRAINT PK_product_orders PRIMARY KEY (order_id),
    CONSTRAINT FK_orders_users FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT CK_orders_status CHECK (status IN ('Menunggu','Dikonfirmasi','Batal')),
    CONSTRAINT CK_orders_total CHECK (total_harga >= 0)
);
CREATE INDEX idx_product_orders_status ON product_orders (status, created_at);
CREATE INDEX idx_product_orders_user ON product_orders (user_id);

CREATE TABLE product_order_items (
    item_id      UUID          NOT NULL DEFAULT gen_random_uuid(),
    order_id     UUID          NOT NULL,
    product_id   UUID          NOT NULL,
    qty          INT           NOT NULL,
    harga_satuan NUMERIC(10,0) NOT NULL,               -- harga saat dipesan
    subtotal     NUMERIC       GENERATED ALWAYS AS (qty * harga_satuan) STORED,
    CONSTRAINT PK_product_order_items PRIMARY KEY (item_id),
    CONSTRAINT FK_items_orders FOREIGN KEY (order_id) REFERENCES product_orders(order_id),
    CONSTRAINT FK_items_products FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT CK_items_qty CHECK (qty > 0),
    CONSTRAINT CK_items_harga CHECK (harga_satuan > 0)
);
CREATE INDEX idx_product_order_items_order_id ON product_order_items (order_id);

-- INVENTARIS, REKAP, NOTIFIKASI, AUDIT
CREATE TABLE inventaris (
    inventaris_id UUID         NOT NULL DEFAULT gen_random_uuid(),
    nama_barang   VARCHAR(100) NOT NULL,
    kategori      VARCHAR(255) NOT NULL,
    kondisi       VARCHAR(20)  NOT NULL DEFAULT 'Baik',
    satuan        VARCHAR(20)  NOT NULL DEFAULT 'pcs',
    jumlah        INT          NOT NULL DEFAULT 0,
    CONSTRAINT PK_inventaris PRIMARY KEY (inventaris_id),
    CONSTRAINT CK_inv_kondisi CHECK (kondisi IN ('Baik','Rusak','Perlu Ganti')),
    CONSTRAINT CK_inv_jumlah CHECK (jumlah >= 0)
);
CREATE UNIQUE INDEX uq_inventaris_nama ON inventaris (nama_barang);
CREATE INDEX idx_inventaris_kategori ON inventaris (kategori);

CREATE TABLE rekap_harian (
    tanggal          DATE          NOT NULL,
    treatment        VARCHAR(50)   NULL,
    harga_treatment  NUMERIC(12,0) NOT NULL DEFAULT 0,   -- pendapatan treatment
    harga_produk     NUMERIC(12,0) NOT NULL DEFAULT 0,   -- pendapatan produk
    jumlah_selesai   INT           NOT NULL DEFAULT 0,
    jumlah_batal     INT           NOT NULL DEFAULT 0,
    total_pesanan    INT           NOT NULL DEFAULT 0,
    total_pendapatan NUMERIC(12,0) GENERATED ALWAYS AS (harga_treatment + harga_produk) STORED,
    CONSTRAINT PK_rekap_harian PRIMARY KEY (tanggal),
    CONSTRAINT CK_rekap_nonneg CHECK (harga_treatment >= 0 AND harga_produk >= 0
        AND jumlah_selesai >= 0 AND jumlah_batal >= 0 AND total_pesanan >= 0)
);

CREATE TABLE notifikasi (
    notif_id     UUID         NOT NULL DEFAULT gen_random_uuid(),
    jenis        VARCHAR(100) NOT NULL,                -- AntreanBaru atau PesananBaru
    tujuan       VARCHAR(20)  NOT NULL,                -- chat id Telegram penerima
    isi_pesan    VARCHAR(500) NOT NULL,
    status_kirim VARCHAR(20)  NOT NULL DEFAULT 'Belum terkirim',
    waktu_kirim  TIMESTAMP(0) NULL,                    -- diisi bot setelah terkirim
    jumlah_coba  INT          NOT NULL DEFAULT 0,      -- berapa kali bot mencoba mengirim
    error_terakhir VARCHAR(255) NULL,                  -- pesan error dari Telegram bila gagal
    booking_id   UUID         NULL,
    order_id     UUID         NULL,
    CONSTRAINT PK_notifikasi PRIMARY KEY (notif_id),
    CONSTRAINT FK_notif_bookings FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
    CONSTRAINT FK_notif_orders FOREIGN KEY (order_id) REFERENCES product_orders(order_id),
    CONSTRAINT CK_notif_status CHECK (status_kirim IN ('Belum terkirim','Terkirim','Gagal')),
    CONSTRAINT CK_notif_pemicu CHECK (booking_id IS NULL OR order_id IS NULL)
);
CREATE INDEX idx_notifikasi_status_kirim ON notifikasi (status_kirim);
CREATE INDEX idx_notifikasi_waktu_kirim ON notifikasi (waktu_kirim);

CREATE TABLE audit_logs (
    log_id        UUID         NOT NULL DEFAULT gen_random_uuid(),
    actor_id      UUID         NULL,
    actor_role    VARCHAR(20)  NOT NULL,
    actor_email   VARCHAR(150) NOT NULL,
    action_type   VARCHAR(50)  NOT NULL,
    resource_type VARCHAR(50)  NULL,
    resource_id   UUID         NULL,
    old_values    JSONB        NULL,                   -- otomatis valid JSON, tidak perlu CHECK ISJSON
    new_values    JSONB        NULL,
    ip_address    VARCHAR(45)  NOT NULL,
    created_at    TIMESTAMP(0) NOT NULL DEFAULT now_wib(),
    CONSTRAINT PK_audit_logs PRIMARY KEY (log_id)
);
CREATE INDEX idx_audit_logs_actor_id ON audit_logs (actor_id);
CREATE INDEX idx_audit_logs_actor_email ON audit_logs (actor_email);
CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at DESC);

-- =====================================================================
-- FUNCTION (TSD 5.2 dan 3.3)
-- =====================================================================
-- Panjang satu blok dalam menit: (jam tutup - jam buka) / jumlah blok. Default 270 / 6 = 45.
CREATE FUNCTION fn_block_minutes() RETURNS int
LANGUAGE sql STABLE AS $$
    SELECT (EXTRACT(EPOCH FROM (s.jam_tutup - s.jam_buka)) / 60 / s.jumlah_blok_waktu)::int
    FROM setting_operasional s WHERE s.setting_id = 1;
$$;

-- Jam mulai blok ke-n (blok 1 = jam buka)
CREATE FUNCTION fn_block_start(p_blok int) RETURNS time
LANGUAGE sql STABLE AS $$
    SELECT (s.jam_buka + ((p_blok - 1) * fn_block_minutes()) * INTERVAL '1 minute')::time
    FROM setting_operasional s WHERE s.setting_id = 1;
$$;

-- Jam selesai blok ke-n = jam mulai blok berikutnya
CREATE FUNCTION fn_block_end(p_blok int) RETURNS time
LANGUAGE sql STABLE AS $$
    SELECT fn_block_start(p_blok + 1);
$$;

-- Tanggal ini hari operasional, penerimaan antrean 'Buka', dan tidak ada di tanggal_tutup?
CREATE FUNCTION fn_is_bookable_date(p_tanggal date) RETURNS boolean
LANGUAGE sql STABLE AS $$
    SELECT EXISTS (
        SELECT 1 FROM setting_operasional s
        WHERE s.setting_id = 1
          AND s.status = 'Buka'
          AND EXTRACT(ISODOW FROM p_tanggal)::int::text
              = ANY (string_to_array(replace(s.hari_operasional, ' ', ''), ','))   -- 1=Senin
          AND NOT EXISTS (SELECT 1 FROM tanggal_tutup t WHERE t.tanggal = p_tanggal)
    );
$$;

-- Senin minggu aktif. Sabtu/Minggu, atau Jumat setelah jam tutup, berpindah ke minggu depan.
CREATE FUNCTION fn_window_start() RETURNS date
LANGUAGE sql STABLE AS $$
    SELECT CASE
        WHEN EXTRACT(ISODOW FROM now_wib())::int >= 6
          OR (EXTRACT(ISODOW FROM now_wib())::int = 5
              AND now_wib()::time >= (SELECT s.jam_tutup FROM setting_operasional s WHERE s.setting_id = 1))
        THEN now_wib()::date - (EXTRACT(ISODOW FROM now_wib())::int - 1) + 7
        ELSE now_wib()::date - (EXTRACT(ISODOW FROM now_wib())::int - 1)
    END;
$$;

-- Batas akhir tanggal yang boleh dipesan: customer sampai Minggu minggu aktif,
-- admin sampai Minggu minggu berikutnya.
CREATE FUNCTION fn_window_end(p_admin boolean) RETURNS date
LANGUAGE sql STABLE AS $$
    SELECT fn_window_start() + CASE WHEN p_admin THEN 13 ELSE 6 END;
$$;

-- Daftar blok pada satu tanggal beserta statusnya:
--   tersedia | terisi | terlewat | ditutup | belum_dibuka
-- Customer: blok terlewat bila mulainya kurang dari 15 menit lagi.
-- Admin (p_admin = true): blok baru terlewat setelah selesai.
CREATE FUNCTION fn_slots(p_tanggal date, p_admin boolean DEFAULT false, p_customer uuid DEFAULT NULL)
RETURNS TABLE (blok int, jam_mulai time, jam_selesai time, status varchar, is_mine boolean)
LANGUAGE sql STABLE AS $$
    SELECT g.n,
           fn_block_start(g.n),
           fn_block_end(g.n),
           (CASE
              WHEN NOT fn_is_bookable_date(p_tanggal) THEN 'ditutup'
              WHEN EXISTS (SELECT 1 FROM bookings b
                           WHERE b.tanggal = p_tanggal AND b.status <> 'Batal'
                             AND g.n >= b.blok_awal AND g.n < b.blok_awal + b.jumlah_blok) THEN 'terisi'
              WHEN p_tanggal < now_wib()::date THEN 'terlewat'
              WHEN p_tanggal > fn_window_end(p_admin) THEN 'belum_dibuka'
              WHEN p_tanggal = now_wib()::date
                   AND (CASE WHEN p_admin THEN fn_block_end(g.n) <= now_wib()::time
                             ELSE fn_block_start(g.n) - INTERVAL '15 minutes' <= now_wib()::time END) THEN 'terlewat'
              ELSE 'tersedia'
            END)::varchar,
           (p_customer IS NOT NULL AND EXISTS (
              SELECT 1 FROM bookings b
              WHERE b.tanggal = p_tanggal AND b.status <> 'Batal' AND b.customer_id = p_customer
                AND g.n >= b.blok_awal AND g.n < b.blok_awal + b.jumlah_blok))
    FROM generate_series(1, (SELECT s.jumlah_blok_waktu FROM setting_operasional s WHERE s.setting_id = 1)) AS g(n);
$$;

CREATE FUNCTION fn_calc_revenue(p_tanggal date)
RETURNS TABLE (tanggal date, total_visitors bigint, service_revenue numeric,
               product_revenue numeric, total_revenue numeric)
LANGUAGE sql STABLE AS $$
    SELECT x.tanggal, x.total_visitors, x.service_revenue, x.product_revenue,
           x.service_revenue + x.product_revenue AS total_revenue
    FROM (
        SELECT p_tanggal AS tanggal,
               (SELECT COUNT(*) FROM bookings bk
                 WHERE bk.tanggal = p_tanggal AND bk.status = 'Selesai') AS total_visitors,
               (SELECT COALESCE(SUM(bk.harga), 0) FROM bookings bk
                 WHERE bk.tanggal = p_tanggal AND bk.status = 'Selesai') AS service_revenue,
               (SELECT COALESCE(SUM(po.total_harga), 0) FROM product_orders po
                 WHERE po.status = 'Dikonfirmasi' AND po.confirmed_at::date = p_tanggal) AS product_revenue
    ) x;
$$;

-- =====================================================================
-- VIEW (TSD 5.3 dan 3.3)
-- =====================================================================
-- Live antrean semua tanggal (booking Batal tidak tampil). Hanya nama depan, tanpa WhatsApp.
CREATE VIEW v_live_queue AS
SELECT b.booking_id,
       b.tanggal,
       b.customer_id,                              -- untuk penanda antrean milik sendiri, jangan dikirim ke publik
       b.queue_number,
       b.blok_awal,
       b.jumlah_blok,
       b.status,
       b.queue_order,
       t.nama_treatment AS treatment_name,
       split_part(COALESCE(u.full_name, b.nama_walkin), ' ', 1) AS nama_depan,
       fn_block_start(b.blok_awal) AS jam_mulai,
       fn_block_end(b.blok_awal + b.jumlah_blok - 1) AS jam_selesai
FROM bookings b
JOIN treatments t ON t.treatment_id = b.treatment_id
LEFT JOIN users u ON u.user_id = b.customer_id
WHERE b.status <> 'Batal';

CREATE VIEW v_daily_recap AS
WITH b AS (
    SELECT tanggal,
           COUNT(CASE WHEN status = 'Selesai' THEN 1 END) AS total_visitors,
           COUNT(CASE WHEN status = 'Batal' THEN 1 END) AS total_batal,
           COALESCE(SUM(CASE WHEN status = 'Selesai' THEN harga END), 0) AS service_revenue
    FROM bookings GROUP BY tanggal
), p AS (
    SELECT confirmed_at::date AS tanggal,
           COUNT(*) AS total_pesanan,
           SUM(total_harga) AS product_revenue
    FROM product_orders
    WHERE status = 'Dikonfirmasi'
    GROUP BY confirmed_at::date
)
SELECT COALESCE(b.tanggal, p.tanggal) AS tanggal,
       COALESCE(b.total_visitors, 0) AS total_visitors,
       COALESCE(b.total_batal, 0) AS total_batal,
       COALESCE(p.total_pesanan, 0) AS total_pesanan,
       COALESCE(b.service_revenue, 0) AS service_revenue,
       COALESCE(p.product_revenue, 0) AS product_revenue,
       COALESCE(b.service_revenue, 0) + COALESCE(p.product_revenue, 0) AS total_revenue
FROM b FULL OUTER JOIN p ON b.tanggal = p.tanggal;

-- =====================================================================
-- STORED PROCEDURE (TSD 5.1)
-- Di PostgreSQL dibuat sebagai FUNCTION yang mengembalikan hasil,
-- jadi dipanggil dengan:  SELECT * FROM sp_assign_queue(...);
-- =====================================================================

-- Membuat booking pada blok tertentu.
-- result: SUCCESS, NOT_CONFIGURED, INVALID_OWNER, CUSTOMER_NOT_FOUND, DATE_CLOSED, OUT_OF_WINDOW,
--         TREATMENT_INACTIVE, NEEDS_CONSULTATION, BLOCK_INVALID, EXCEEDS_CLOSING, SLOT_PASSED,
--         ALREADY_BOOKED, SLOT_TAKEN, ERROR
-- Customer: p_customer_id terisi, p_admin_id NULL. Treatment lebih dari satu blok ditolak (NEEDS_CONSULTATION).
-- Admin   : p_admin_id terisi. Untuk walk-in, p_customer_id NULL dan p_nama_walkin terisi.
CREATE FUNCTION sp_assign_queue(
    p_customer_id  uuid,
    p_treatment_id uuid,
    p_tanggal      date,
    p_blok         int,
    p_sumber       varchar DEFAULT 'Website',     -- Website | Barcode | Manual
    p_admin_id     uuid    DEFAULT NULL,
    p_nama_walkin  varchar DEFAULT NULL,
    p_wa_walkin    varchar DEFAULT NULL
)
RETURNS TABLE (result varchar, out_queue_number int, out_booking_id uuid)
LANGUAGE plpgsql AS $$
DECLARE
    v_is_admin   boolean   := p_admin_id IS NOT NULL;
    v_now        timestamp := now_wib();
    v_blok_total int;
    v_len        int;
    v_durasi     int;
    v_harga      numeric;
    v_aktif      boolean;
    v_n          int;
    v_baru       uuid := gen_random_uuid();
BEGIN
    -- kunci per tanggal supaya dua request bersamaan tidak berebut blok yang sama
    PERFORM pg_advisory_xact_lock(hashtext('queue_' || p_tanggal::text));

    SELECT s.jumlah_blok_waktu INTO v_blok_total FROM setting_operasional s WHERE s.setting_id = 1;
    IF v_blok_total IS NULL THEN
        RETURN QUERY SELECT 'NOT_CONFIGURED'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;
    v_len := fn_block_minutes();

    -- pemilik antrean
    IF p_customer_id IS NULL THEN
        IF NOT v_is_admin OR p_nama_walkin IS NULL THEN
            RETURN QUERY SELECT 'INVALID_OWNER'::varchar, NULL::int, NULL::uuid; RETURN;
        END IF;
    ELSIF NOT EXISTS (SELECT 1 FROM users u WHERE u.user_id = p_customer_id AND u.is_active) THEN
        RETURN QUERY SELECT 'CUSTOMER_NOT_FOUND'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;

    -- tanggal
    IF NOT fn_is_bookable_date(p_tanggal) THEN
        RETURN QUERY SELECT 'DATE_CLOSED'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;
    IF p_tanggal < v_now::date OR p_tanggal > fn_window_end(v_is_admin) THEN
        RETURN QUERY SELECT 'OUT_OF_WINDOW'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;

    -- treatment dan jumlah blok yang dibutuhkan
    SELECT t.durasi, t.harga, t.is_active INTO v_durasi, v_harga, v_aktif
    FROM treatments t WHERE t.treatment_id = p_treatment_id;
    IF v_aktif IS NULL OR NOT v_aktif THEN
        RETURN QUERY SELECT 'TREATMENT_INACTIVE'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;
    v_n := CEIL(v_durasi::numeric / v_len)::int;
    IF v_n > 1 AND NOT v_is_admin THEN
        RETURN QUERY SELECT 'NEEDS_CONSULTATION'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;

    -- blok
    IF p_blok IS NULL OR p_blok < 1 OR p_blok > v_blok_total THEN
        RETURN QUERY SELECT 'BLOCK_INVALID'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;
    IF p_blok + v_n - 1 > v_blok_total THEN
        RETURN QUERY SELECT 'EXCEEDS_CLOSING'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;

    -- waktu (hanya berlaku untuk hari ini)
    IF p_tanggal = v_now::date THEN
        IF v_is_admin THEN
            IF fn_block_end(p_blok) <= v_now::time THEN
                RETURN QUERY SELECT 'SLOT_PASSED'::varchar, NULL::int, NULL::uuid; RETURN;
            END IF;
        ELSIF fn_block_start(p_blok) - INTERVAL '15 minutes' <= v_now::time THEN
            RETURN QUERY SELECT 'SLOT_PASSED'::varchar, NULL::int, NULL::uuid; RETURN;
        END IF;
    END IF;

    -- satu booking per customer per hari
    IF p_customer_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.customer_id = p_customer_id AND b.tanggal = p_tanggal AND b.status <> 'Batal') THEN
        RETURN QUERY SELECT 'ALREADY_BOOKED'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;

    -- blok harus kosong
    IF EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.tanggal = p_tanggal AND b.status <> 'Batal'
          AND b.blok_awal < p_blok + v_n AND b.blok_awal + b.jumlah_blok > p_blok) THEN
        RETURN QUERY SELECT 'SLOT_TAKEN'::varchar, NULL::int, NULL::uuid; RETURN;
    END IF;

    INSERT INTO bookings (booking_id, customer_id, nama_walkin, whatsapp_walkin, treatment_id, tanggal,
                          blok_awal, jumlah_blok, jam_booking, queue_number, queue_order,
                          status, sumber, harga, admin_id)
    VALUES (v_baru, p_customer_id,
            CASE WHEN p_customer_id IS NULL THEN p_nama_walkin END,
            CASE WHEN p_customer_id IS NULL THEN p_wa_walkin END,
            p_treatment_id, p_tanggal,
            p_blok, v_n, fn_block_start(p_blok), p_blok, p_blok,
            'Menunggu', p_sumber, v_harga, p_admin_id);

    RETURN QUERY SELECT 'SUCCESS'::varchar, p_blok, v_baru;
EXCEPTION
    WHEN exclusion_violation THEN      -- dua request bersamaan, blok sudah diambil lebih dulu
        RETURN QUERY SELECT 'SLOT_TAKEN'::varchar, NULL::int, NULL::uuid;
    WHEN unique_violation THEN         -- customer sudah punya booking di tanggal itu
        RETURN QUERY SELECT 'ALREADY_BOOKED'::varchar, NULL::int, NULL::uuid;
    WHEN OTHERS THEN
        RAISE WARNING 'sp_assign_queue gagal: % (%)', SQLERRM, SQLSTATE;
        RETURN QUERY SELECT 'ERROR'::varchar, NULL::int, NULL::uuid;
END;
$$;

-- action: panggil | konfirmasi | selesai | skip | batal
-- result: SUCCESS, NOT_FOUND, INVALID_TRANSITION, TOO_LATE, NOT_TODAY, HAS_ACTIVE_SERVICE
-- Customer hanya boleh membatalkan antreannya sendiri, yang masih Menunggu, sebelum blok dimulai.
-- Admin boleh membatalkan, men-skip, atau menyelesaikan kapan saja (termasuk antrean tanggal lalu
-- yang belum ditutup). Memanggil dan men-skip hanya untuk antrean hari ini.
CREATE FUNCTION sp_update_queue_status(
    p_booking_id  uuid,
    p_action      varchar,
    p_admin_id    uuid DEFAULT NULL,
    p_customer_id uuid DEFAULT NULL               -- diisi saat pelanggan membatalkan antreannya sendiri
)
RETURNS varchar
LANGUAGE plpgsql AS $$
DECLARE
    v_status  varchar;
    v_tanggal date;
    v_pemilik uuid;
    v_jam     time;
    v_now     timestamp := now_wib();
BEGIN
    SELECT b.status, b.tanggal, b.customer_id, b.jam_booking INTO v_status, v_tanggal, v_pemilik, v_jam
    FROM bookings b WHERE b.booking_id = p_booking_id
    FOR UPDATE;

    IF NOT FOUND OR (p_customer_id IS NOT NULL AND v_pemilik IS DISTINCT FROM p_customer_id) THEN
        RETURN 'NOT_FOUND';
    END IF;

    -- kunci per tanggal (sama dengan sp_assign_queue) agar panggil/skip tidak balapan
    PERFORM pg_advisory_xact_lock(hashtext('queue_' || v_tanggal::text));

    IF p_customer_id IS NOT NULL THEN
        IF p_action <> 'batal' OR v_status <> 'Menunggu' THEN
            RETURN 'INVALID_TRANSITION';
        END IF;
        IF v_tanggal < v_now::date OR (v_tanggal = v_now::date AND v_jam <= v_now::time) THEN
            RETURN 'TOO_LATE';
        END IF;
    END IF;

    IF NOT (   (p_action = 'panggil'    AND v_status = 'Menunggu')
            OR (p_action = 'konfirmasi' AND v_status = 'Dipanggil')
            OR (p_action = 'selesai'    AND v_status = 'Dilayani')
            OR (p_action IN ('skip','batal') AND v_status IN ('Menunggu','Dipanggil'))) THEN
        RETURN 'INVALID_TRANSITION';
    END IF;

    IF p_action IN ('panggil','skip') AND v_tanggal <> v_now::date THEN
        RETURN 'NOT_TODAY';
    END IF;

    IF p_action = 'panggil' THEN
        IF EXISTS (SELECT 1 FROM bookings b WHERE b.tanggal = v_tanggal AND b.status = 'Dilayani') THEN
            RETURN 'HAS_ACTIVE_SERVICE';
        END IF;
        UPDATE bookings SET status = 'Dipanggil', called_at = v_now
        WHERE booking_id = p_booking_id;
    ELSIF p_action = 'konfirmasi' THEN
        UPDATE bookings SET status = 'Dilayani', started_at = v_now
        WHERE booking_id = p_booking_id;
    ELSIF p_action = 'skip' THEN
        UPDATE bookings
        SET status = 'Menunggu',
            queue_order = (SELECT MAX(x.queue_order) FROM bookings x WHERE x.tanggal = v_tanggal) + 1,
            skip_count = skip_count + 1,
            called_at = NULL
        WHERE booking_id = p_booking_id;
    ELSIF p_action = 'selesai' THEN
        UPDATE bookings SET status = 'Selesai', finished_at = v_now
        WHERE booking_id = p_booking_id;
    ELSE
        UPDATE bookings SET status = 'Batal', finished_at = v_now
        WHERE booking_id = p_booking_id;
    END IF;

    RETURN 'SUCCESS';
END;
$$;

-- result: SUCCESS, NOT_FOUND, ALREADY_CONFIRMED, STOCK_INSUFFICIENT
CREATE FUNCTION sp_confirm_product_order(p_order_id uuid, p_admin_id uuid)
RETURNS varchar
LANGUAGE plpgsql AS $$
DECLARE
    v_status varchar;
BEGIN
    SELECT o.status INTO v_status
    FROM product_orders o WHERE o.order_id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN 'NOT_FOUND';
    END IF;
    IF v_status <> 'Menunggu' THEN
        RETURN 'ALREADY_CONFIRMED';
    END IF;

    -- kunci semua produk di pesanan (urut product_id agar tidak deadlock)
    PERFORM 1 FROM products p
    WHERE p.product_id IN (SELECT i.product_id FROM product_order_items i WHERE i.order_id = p_order_id)
    ORDER BY p.product_id
    FOR UPDATE;

    IF EXISTS (
        SELECT 1
        FROM products p
        JOIN (SELECT i.product_id, SUM(i.qty) AS qty
              FROM product_order_items i WHERE i.order_id = p_order_id
              GROUP BY i.product_id) q ON q.product_id = p.product_id
        WHERE p.stok < q.qty) THEN
        RETURN 'STOCK_INSUFFICIENT';
    END IF;

    UPDATE products p
    SET stok = p.stok - q.qty
    FROM (SELECT i.product_id, SUM(i.qty) AS qty
          FROM product_order_items i WHERE i.order_id = p_order_id
          GROUP BY i.product_id) q
    WHERE q.product_id = p.product_id;

    UPDATE product_orders
    SET status = 'Dikonfirmasi', confirmed_by = p_admin_id, confirmed_at = now_wib()
    WHERE order_id = p_order_id;

    RETURN 'SUCCESS';
END;
$$;

-- =====================================================================
-- DATA AWAL
-- =====================================================================
-- Pengaturan operasional (wajib ada satu baris). Senin-Jumat, 08.00-12.30, 6 blok x 45 menit.
-- GANTI telegram_chat_id dengan chat id Telegram owner:
--   UPDATE setting_operasional SET telegram_chat_id = '123456789';
INSERT INTO setting_operasional (hari_operasional, telegram_chat_id, status, jam_buka, jam_tutup, jumlah_blok_waktu)
VALUES ('1,2,3,4,5', '0', 'Buka', '08:00', '12:30', 6);

-- Libur nasional yang jatuh pada Senin-Jumat (SKB 3 Menteri). Cuti bersama sengaja dikosongkan:
-- admin menambahkannya sendiri bila studio ingin tutup. Tanggal Idulfitri dan Iduladha ditetapkan
-- Menteri Agama dan bisa bergeser, periksa lagi saat pengumuman resminya keluar.
INSERT INTO tanggal_tutup (tanggal, jenis, keterangan) VALUES
    ('2026-12-25', 'Libur Nasional', 'Hari Raya Natal'),
    ('2027-01-01', 'Libur Nasional', 'Tahun Baru Masehi'),
    ('2027-01-05', 'Libur Nasional', 'Isra Mikraj Nabi Muhammad SAW'),
    ('2027-03-08', 'Libur Nasional', 'Hari Suci Nyepi'),
    ('2027-03-10', 'Libur Nasional', 'Hari Raya Idulfitri'),
    ('2027-03-11', 'Libur Nasional', 'Hari Raya Idulfitri'),
    ('2027-03-26', 'Libur Nasional', 'Wafat Yesus Kristus'),
    ('2027-05-06', 'Libur Nasional', 'Kenaikan Yesus Kristus'),
    ('2027-05-17', 'Libur Nasional', 'Hari Raya Iduladha'),
    ('2027-05-20', 'Libur Nasional', 'Hari Raya Waisak'),
    ('2027-06-01', 'Libur Nasional', 'Hari Lahir Pancasila'),
    ('2027-08-17', 'Libur Nasional', 'Hari Kemerdekaan Republik Indonesia');

-- =====================================================================
-- TRIGGER (TSD 5.4)
-- =====================================================================

-- Audit log append-only
CREATE FUNCTION fn_audit_log_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs bersifat append-only dan tidak boleh diubah atau dihapus.'
        USING ERRCODE = 'P0001';
END;
$$;

CREATE TRIGGER trg_audit_log_immutable
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log_immutable();

CREATE TRIGGER trg_audit_log_no_truncate
    BEFORE TRUNCATE ON audit_logs
    FOR EACH STATEMENT EXECUTE FUNCTION fn_audit_log_immutable();

-- Notifikasi ke owner untuk antrean online dan pesanan produk baru (dibaca bot Telegram)
CREATE FUNCTION fn_notify_new_queue() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.sumber <> 'Manual' THEN
        INSERT INTO notifikasi (jenis, tujuan, isi_pesan, booking_id)
        SELECT 'AntreanBaru', s.telegram_chat_id,
               'Antrean baru Q-' || lpad(NEW.queue_number::text, 3, '0') || ' (' || to_char(NEW.tanggal, 'DD-MM-YYYY')
                   || ' ' || to_char(NEW.jam_booking, 'HH24:MI') || ') untuk ' || t.nama_treatment,
               NEW.booking_id
        FROM treatments t
        CROSS JOIN setting_operasional s
        WHERE t.treatment_id = NEW.treatment_id;
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_new_queue
    AFTER INSERT ON bookings
    FOR EACH ROW EXECUTE FUNCTION fn_notify_new_queue();

CREATE FUNCTION fn_notify_new_order() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO notifikasi (jenis, tujuan, isi_pesan, order_id)
    SELECT 'PesananBaru', s.telegram_chat_id,
           'Pesanan produk baru senilai Rp' || NEW.total_harga::text,
           NEW.order_id
    FROM setting_operasional s;
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_new_order
    AFTER INSERT ON product_orders
    FOR EACH ROW EXECUTE FUNCTION fn_notify_new_order();

-- trg_audit_generic: satu fungsi dipakai semua tabel (INSERT, UPDATE, DELETE).
-- Kolom password_hash sengaja tidak ikut dicatat.
-- Argumen trigger = nama kolom primary key (UUID) untuk resource_id.
-- Identitas pelaku dibaca dari setting sesi, diisi backend per transaksi, contoh:
--   SELECT set_config('app.user_id',    $1, true),
--          set_config('app.user_role',  $2, true),
--          set_config('app.user_email', $3, true),
--          set_config('app.ip_address', $4, true);
CREATE FUNCTION fn_audit_generic() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_old jsonb;
    v_new jsonb;
    v_uid text := NULLIF(current_setting('app.user_id', true), '');
BEGIN
    IF TG_OP IN ('UPDATE','DELETE') THEN v_old := to_jsonb(OLD) - 'password_hash'; END IF;
    IF TG_OP IN ('INSERT','UPDATE') THEN v_new := to_jsonb(NEW) - 'password_hash'; END IF;

    INSERT INTO audit_logs (actor_id, actor_role, actor_email, action_type, resource_type,
                            resource_id, old_values, new_values, ip_address)
    VALUES (
        CASE WHEN v_uid ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             THEN v_uid::uuid END,
        COALESCE(NULLIF(current_setting('app.user_role', true), ''), 'System'),
        COALESCE(NULLIF(current_setting('app.user_email', true), ''), 'system'),
        TG_TABLE_NAME || '_' || TG_OP,
        TG_TABLE_NAME,
        CASE WHEN TG_NARGS > 0 THEN (COALESCE(v_new, v_old) ->> TG_ARGV[0])::uuid END,
        v_old,
        v_new,
        COALESCE(NULLIF(current_setting('app.ip_address', true), ''), '0.0.0.0')
    );
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_audit_generic_users
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('user_id');
CREATE TRIGGER trg_audit_generic_admin
    AFTER INSERT OR UPDATE OR DELETE ON admin
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('admin_id');
CREATE TRIGGER trg_audit_generic_bookings
    AFTER INSERT OR UPDATE OR DELETE ON bookings
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('booking_id');
CREATE TRIGGER trg_audit_generic_treatments
    AFTER INSERT OR UPDATE OR DELETE ON treatments
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('treatment_id');
CREATE TRIGGER trg_audit_generic_products
    AFTER INSERT OR UPDATE OR DELETE ON products
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('product_id');
CREATE TRIGGER trg_audit_generic_product_orders
    AFTER INSERT OR UPDATE OR DELETE ON product_orders
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('order_id');
CREATE TRIGGER trg_audit_generic_inventaris
    AFTER INSERT OR UPDATE OR DELETE ON inventaris
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('inventaris_id');
CREATE TRIGGER trg_audit_generic_login_attempts
    AFTER INSERT OR UPDATE OR DELETE ON login_attempts
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic('attempt_id');
-- tanggal_tutup memakai DATE sebagai kunci, jadi resource_id dibiarkan NULL
CREATE TRIGGER trg_audit_generic_tanggal_tutup
    AFTER INSERT OR UPDATE OR DELETE ON tanggal_tutup
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic();
-- setting_id bertipe INT, bukan UUID, jadi resource_id dibiarkan NULL (nilainya tetap ada di old/new_values)
CREATE TRIGGER trg_audit_generic_setting_operasional
    AFTER INSERT OR UPDATE OR DELETE ON setting_operasional
    FOR EACH ROW EXECUTE FUNCTION fn_audit_generic();

/* Catatan: trg_notify_queue_changed (pg_notify untuk SSE) belum dibuat.
   Sekarang sudah bisa di PostgreSQL (LISTEN/NOTIFY), tapi untuk awal cukup
   backend membaca v_live_queue setiap 2 detik. */

-- ---------------------------------------------------------------------
-- OPSIONAL: data contoh treatment untuk tes.
-- ---------------------------------------------------------------------
-- INSERT INTO treatments (nama_treatment, deskripsi, harga, durasi) VALUES
--   ('Potong Rambut', 'Potong rambut standar', 50000, 30),
--   ('Creambath',     'Creambath dan pijat kepala', 80000, 45),
--   ('Pewarnaan',     'Pewarnaan rambut (perlu konsultasi)', 250000, 180);
