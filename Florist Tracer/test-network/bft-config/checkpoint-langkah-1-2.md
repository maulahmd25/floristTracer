# Checkpoint Langkah 1 dan 2

## Langkah 1 — Network Bootstrap & Compose
- Lokasi: `fabric-samples/test-network/bft-config`
- Perintah utama:
  - `docker compose -f docker-compose-net.yaml up -d`
- Apa yang berhasil:
  - Orderer `orderer.example.com` berjalan
  - Peer `peer0.flowerfarm.example.com`, `peer1.flowerfarm.example.com`, `peer0.florist.example.com`, `peer1.florist.example.com` berjalan
  - CouchDB service untuk masing-masing peer berjalan
  - CLI container tersedia untuk eksekusi perintah Fabric
- Perbaikan yang dilakukan:
  - `docker-compose-net.yaml` diupdate agar setiap peer memiliki env vars TLS dan MSP secara eksplisit
  - `couchdb` dikonfigurasi dengan `COUCHDB_USER=admin` dan `COUCHDB_PASSWORD=password`
  - Peer diupdate untuk menggunakan credential CouchDB yang valid

## Langkah 2 — Buat Channel dan Join Peer
- Channel: `flowerchannel`
- Perintah utama:
  - `peer channel create -o orderer.example.com:7050 -c flowerchannel ...`
  - `peer channel join -b channel-artifacts/flowerchannel.block`
- Hasil:
  - `flowerchannel.block` berhasil dibuat
  - `peer0.flowerfarm.example.com` berhasil join channel
  - `peer1.flowerfarm.example.com` berhasil join channel
  - `peer0.florist.example.com` berhasil join channel
  - `peer1.florist.example.com` berhasil join channel
- Verifikasi yang disarankan:
  - `peer channel list`
  - `peer channel getinfo -c flowerchannel`

## Catatan
- Semua perintah channel join dijalankan dari container `cli`
- `CORE_PEER_TLS_ROOTCERT_FILE` harus menunjuk ke file ca cert peer yang benar
- Setelah langkah 2 selesai, jaringan Fabric sudah siap untuk tahap aplikasi berikutnya
