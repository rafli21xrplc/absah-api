# Reset kata sandi staf (operator Absah)

Untuk staf yang lupa kata sandi (AKUN-01). Hanya operator Absah yang menjalankan, dari terminalnya sendiri. Jangan lewat CI atau job runner: tautan yang tercetak setara dengan kata sandi.

## Sebelum menjalankan

1. Permintaan datang dari admin aktif sekolah itu.
2. Telepon balik **nomor yang sudah tercatat sebelumnya**, bukan nomor di pesan permintaan. Pastikan nama staf, email, dan bahwa staf itu sendiri yang meminta. Bila yang lupa adalah admin, konfirmasi ke kepala sekolah lewat nomor tercatat.
3. **Akun di lebih dari satu sekolah:** sandi berlaku untuk semua sekolahnya. Konfirmasi juga ke admin aktif di setiap sekolah lain yang masih aktif, lewat nomor tercatat. Tanpa itu, jangan `--apply`. Daftar sekolah akun tampil pada perintah tanpa `--apply`.
4. **Akun admin atau operator (2FA):** pastikan orangnya masih memegang aplikasi autentikator sebelum `--apply`. Perangkat tepercaya ikut dihapus dan 2FA tidak bisa direset.

## Menjalankan

`DATABASE_URL` dan variabel lain harus sama dengan server (lihat docs/environments.md). `BETTER_AUTH_URL` menentukan alamat di tautan.

```
pnpm --filter @absah/server account:reset-password --school <id sekolah> --email <email>
```

Ini hanya menampilkan nama, peran, dan **semua** sekolah akun itu. Belum ada yang berubah. Cocokkan dengan permintaan, lalu:

```
pnpm --filter @absah/server account:reset-password --school <id sekolah> --email <email> \
  --requester "<nama, peran>" --reason "<alasan>" --apply
```

Di server hasil build: `node dist/reset-password.js` dengan argumen yang sama. `--requester` dan `--reason` tersimpan di log audit sekolah: jangan isi data pribadi lain.

## Sesudah `--apply`

- Kata sandi lama mati dan semua sesi akun keluar saat itu juga, di semua sekolahnya.
- Kirim tautan langsung ke nomor atau email staf yang tercatat. Jangan lewat grup atau orang lain.
- Tautan berlaku 60 menit, sekali pakai. Menjalankan perintah lagi mematikan tautan sebelumnya. Bila dua perintah berjalan bersamaan, paling banyak satu tautan hidup; bila tautan ternyata mati, jalankan sekali lagi.
- Pendaftaran 2FA tidak berubah, tetapi kode autentikator diminta lagi di semua perangkat.

## Bila ditolak

| Pesan | Tindakan |
|---|---|
| Tidak ada anggota dengan email itu di sekolah ini | Periksa ejaan email dan id sekolah |
| Keanggotaan ini ditangguhkan | Admin sekolah memutuskan dulu apakah akan diaktifkan |
| Orang ini belum menerima undangan | Admin mengirim ulang undangan |
| Akun ini tidak punya login email dan kata sandi | Orang tua dan pembimbing industri masuk dengan OTP WhatsApp |

Perintah ini **bukan** jalan untuk mengambil alih email yang sudah dipakai orang lain, dan tidak mereset 2FA. Laporkan kasus seperti itu ke pemilik.

Bila perintah gagal di tengah jalan dengan `--apply`, jalankan lagi: aman diulang.
