// ==========================================
// 1. DATA & KONFIGURASI AWAL
// ==========================================
const DEFAULT_DATA = [
  { nama: 'Mariso',                nilai: [32306, 24, 1, 1, 4, 3, 1,  7] },
  { nama: 'Mamajang',              nilai: [25811, 26, 2, 1, 4, 2, 1, 12] },
  { nama: 'Tamalate',              nilai: [ 9363, 50, 3, 1, 8, 4, 1, 10] },
  { nama: 'Rappocini',             nilai: [16346, 64, 4, 3, 7, 4, 1, 11] },
  { nama: 'Makassar',              nilai: [32530, 33, 0, 1, 2, 3, 1, 11] },
  { nama: 'Ujung Pandang',         nilai: [ 9459, 10, 3, 5, 6, 1, 1,  8] },
  { nama: 'Wajo',                  nilai: [14769, 17, 2, 2, 2, 2, 0,  7] },
  { nama: 'Bontoala',              nilai: [26307, 17, 2, 1, 5, 2, 3,  7] },
  { nama: 'Ujung Tanah',           nilai: [ 8346, 29, 1, 0, 1, 2, 2,  5] },
  { nama: 'Kepulauan Sangkarrang', nilai: [ 9745, 36, 0, 0, 0, 2, 1,  0] },
  { nama: 'Tallo',                 nilai: [25387, 58, 1, 0, 8, 3, 3, 11] },
  { nama: 'Panakukkang',           nilai: [ 8468, 28, 4, 1, 6, 4, 2, 10] },
  { nama: 'Manggala',              nilai: [ 6704, 46, 1, 2, 6, 5, 2,  8] },
  { nama: 'Biringkanaya',          nilai: [ 4494, 16, 5, 0, 7, 5, 4, 10] },
  { nama: 'Tamalanrea',            nilai: [ 3353, 45, 1, 1, 4, 5, 1,  7] }
];

const KRITERIA = [
  { kode: 'C1', nama: 'Kepadatan Penduduk', atribut: 'Benefit', bobot: 0.15 },
  { kode: 'C2', nama: 'Jumlah Tenaga Medis', atribut: 'Cost', bobot: 0.20 },
  { kode: 'C3', nama: 'Sarana RS', atribut: 'Cost', bobot: 0.15 },
  { kode: 'C4', nama: 'RS Bersalin', atribut: 'Cost', bobot: 0.10 },
  { kode: 'C5', nama: 'Poliklinik', atribut: 'Cost', bobot: 0.10 },
  { kode: 'C6', nama: 'Puskesmas', atribut: 'Cost', bobot: 0.15 },
  { kode: 'C7', nama: 'Pustu', atribut: 'Cost', bobot: 0.05 },
  { kode: 'C8', nama: 'Apotek', atribut: 'Cost', bobot: 0.10 }
];

let dataset = [];
let results = null;

// Menampilkan matriks hanya jika CSV sudah diimpor
function updateDataPageVisibility() {
  const matrixCard = document.getElementById('matrixDataCard');

  if (!matrixCard) return;

  const sudahImport = localStorage.getItem('spk_saw_topsis_imported') === 'true';

  matrixCard.style.display = sudahImport ? 'block' : 'none';
}

// ==========================================
// 2. LOGIKA PERHITUNGAN SAW & TOPSIS (UTAMA)
// ==========================================
function calculateSPK() {
  const n = dataset.length;
  const m = KRITERIA.length;
  if (n === 0) return null;

  const X = dataset.map(d => d.nilai);
  const R = Array.from({ length: n }, () => new Array(m).fill(0));
  const Y = Array.from({ length: n }, () => new Array(m).fill(0));

  for (let j = 0; j < m; j++) {
  const col = X.map(row => row[j]);
  const max = Math.max(...col);
  const min = Math.min(...col);

  for (let i = 0; i < n; i++) {
    const x = col[i];

    if (KRITERIA[j].atribut === 'Benefit') {
      R[i][j] = max !== 0 ? x / max : 0;
    } else {
      if (min === 0) {
        R[i][j] = (min + 1) / (x + 1);
      } else {
        R[i][j] = x !== 0 ? min / x : 0;
      }
    }

    Y[i][j] = R[i][j] * KRITERIA[j].bobot;
  }
}

  const Aplus = [];
  const Aminus = [];
  for (let j = 0; j < m; j++) {
    const colY = Y.map(row => row[j]);
    Aplus.push(Math.max(...colY));
    Aminus.push(Math.min(...colY));
  }

  const Dplus = [];
  const Dminus = [];
  for (let i = 0; i < n; i++) {
    let sumPlus = 0;
    let sumMinus = 0;
    for (let j = 0; j < m; j++) {
      sumPlus += Math.pow(Y[i][j] - Aplus[j], 2);
      sumMinus += Math.pow(Y[i][j] - Aminus[j], 2);
    }
    Dplus.push(Math.sqrt(sumPlus));
    Dminus.push(Math.sqrt(sumMinus));
  }

  const V = [];
  for (let i = 0; i < n; i++) {
    const total = Dplus[i] + Dminus[i];
    V.push(total === 0 ? 0 : Dminus[i] / total);
  }

  const finalData = dataset.map((d, i) => ({
    nama: d.nama,
    nilai: d.nilai,
    R: R[i],
    Y: Y[i],
    Dplus: Dplus[i],
    Dminus: Dminus[i],
    V: V[i]
  }));

  const sorted = [...finalData].sort((a, b) => b.V - a.V);
  sorted.forEach((item, idx) => { item.rank = idx + 1; });

  return { R, Y, Aplus, Aminus, Dplus, Dminus, V, finalData, sorted };
}



// ==========================================
// 3. RENDER UI UTAMA
// ==========================================
function updateUI() {
  function renderManualDataset() {
  const card = document.getElementById('manualDatasetCard');
  const tbody = document.getElementById('manualDatasetTableBody');

  if (!card || !tbody) return;

  const isImported =
    localStorage.getItem('spk_saw_topsis_imported') === 'true';

  if (!isImported || !dataset || dataset.length === 0) {
    card.style.display = 'none';
    tbody.innerHTML = '';
    return;
  }

  card.style.display = 'block';

  tbody.innerHTML = dataset.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${item.nama}</td>
      ${item.nilai.map(value => `<td>${value}</td>`).join('')}
    </tr>
  `).join('');
}

  // Mengatur tampilan matriks keputusan
  updateDataPageVisibility();

  // Menampilkan tabel kriteria
  const criteriaTableBody = document.getElementById('criteriaTableBody');

  if (criteriaTableBody) {
    criteriaTableBody.innerHTML = KRITERIA.map(k => `
      <tr>
        <td style="font-weight: 600;">${k.kode}</td>
        <td>${k.nama}</td>
        <td>
          <span class="badge badge-${k.atribut.toLowerCase()}">
            ${k.atribut}
          </span>
        </td>
        <td>${k.bobot.toFixed(2)}</td>
      </tr>
    `).join('');
  }

  // Melakukan perhitungan SAW-TOPSIS
  results = calculateSPK();

  // Menampilkan dataset pada kalkulator manual
renderManualDataset();

  // Jika dataset kosong, hentikan proses perhitungan
  if (!results) {
    const kpiTotal = document.getElementById('kpiTotal');
    const kpiTop = document.getElementById('kpiTop');
    const kpiTopVal = document.getElementById('kpiTopVal');

    if (kpiTotal) kpiTotal.textContent = '0';
    if (kpiTop) kpiTop.textContent = '-';
    if (kpiTopVal) kpiTopVal.textContent = '0.0000';

    const emptyTables = [
      'top5TableBody',
      'dashboardWeights',
      'dataTableBody',
      'sawRTableBody',
      'sawYTableBody',
      'topsisIdealTableBody',
      'topsisDistTableBody',
      'finalRankTableBody'
    ];

    emptyTables.forEach(id => {
      const element = document.getElementById(id);
      if (element) element.innerHTML = '';
    });

    return;
  }

  // ======================================
  // DASHBOARD
  // ======================================

  const kpiTotal = document.getElementById('kpiTotal');
  const kpiTop = document.getElementById('kpiTop');
  const kpiTopVal = document.getElementById('kpiTopVal');

  if (kpiTotal) {
    kpiTotal.textContent = dataset.length;
  }

  const top1 = results.sorted[0];

  if (top1) {
    if (kpiTop) kpiTop.textContent = top1.nama;
    if (kpiTopVal) kpiTopVal.textContent = top1.V.toFixed(4);
  }

 
const top5TableBody = document.getElementById('top5TableBody');

if (top5TableBody) {
  top5TableBody.innerHTML =
    results.sorted.slice(0, 5).map(r => `
      <tr>
        <td>
          <span class="badge badge-rank">#${r.rank}</span>
        </td>
        <td style="font-weight: 600;">${r.nama}</td>
        <td>${r.nilai[0].toLocaleString('id-ID')}</td>
        <td>${r.nilai.slice(1, 8).join(' | ')}</td>
        <td style="font-weight: 600; color: var(--primary);">
          ${r.V.toFixed(4)}
        </td>
      </tr>
    `).join('');
}


  const dashboardWeights = document.getElementById('dashboardWeights');

  if (dashboardWeights) {
    dashboardWeights.innerHTML =
      KRITERIA.map(k => `
        <div class="bar-row">
          <div class="bar-label">
            <span>${k.kode}: ${k.nama}</span>
            <span>${(k.bobot * 100).toFixed(0)}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill"
              style="width: ${k.bobot * 100}%;
              ${k.atribut === 'Cost' ? 'background: var(--warning);' : ''}">
            </div>
          </div>
        </div>
      `).join('');
  }

  // ======================================
  // MATRIKS KEPUTUSAN
  // ======================================

  const dataTableBody = document.getElementById('dataTableBody');

  if (dataTableBody) {
    dataTableBody.innerHTML =
      dataset.map((d, i) => `
        <tr>
          <td style="font-weight: 600;">${d.nama}</td>
          ${d.nilai.map((n, j) => `
            <td>${j === 0 ? n.toLocaleString('id-ID') : n}</td>
          `).join('')}
          <td>
            <button class="btn btn-outline btn-sm"
              onclick="editData(${i})">Edit</button>
            <button class="btn btn-danger btn-sm"
              onclick="deleteData(${i})">Hapus</button>
          </td>
        </tr>
      `).join('');
  }

  // ======================================
  // NORMALISASI SAW
  // ======================================

  const sawRTableBody = document.getElementById('sawRTableBody');

  if (sawRTableBody) {
    sawRTableBody.innerHTML =
      results.finalData.map(d => `
        <tr>
          <td style="font-weight: 600;">${d.nama}</td>
          ${d.R.map(v => `<td>${v.toFixed(4)}</td>`).join('')}
        </tr>
      `).join('');
  }

  const sawYTableBody = document.getElementById('sawYTableBody');

  if (sawYTableBody) {
    sawYTableBody.innerHTML =
      results.finalData.map(d => `
        <tr>
          <td style="font-weight: 600;">${d.nama}</td>
          ${d.Y.map(v => `<td>${v.toFixed(4)}</td>`).join('')}
        </tr>
      `).join('');
  }

  // ======================================
  // PERHITUNGAN TOPSIS
  // ======================================

  const topsisIdealTableBody =
    document.getElementById('topsisIdealTableBody');

  if (topsisIdealTableBody) {
    topsisIdealTableBody.innerHTML =
      KRITERIA.map((k, j) => `
        <tr>
          <td style="font-weight: 600;">
            ${k.kode} (${k.nama})
          </td>
          <td style="color: var(--success); font-weight: 600;">
            ${results.Aplus[j].toFixed(4)}
          </td>
          <td style="color: var(--danger); font-weight: 600;">
            ${results.Aminus[j].toFixed(4)}
          </td>
        </tr>
      `).join('');
  }

  const topsisDistTableBody =
    document.getElementById('topsisDistTableBody');

  if (topsisDistTableBody) {
    topsisDistTableBody.innerHTML =
      results.finalData.map(d => `
        <tr>
          <td style="font-weight: 600;">${d.nama}</td>
          <td>${d.Dplus.toFixed(4)}</td>
          <td>${d.Dminus.toFixed(4)}</td>
          <td style="font-weight: 600; color: var(--primary);">
            ${d.V.toFixed(4)}
          </td>
        </tr>
      `).join('');
  }

  // ======================================
  // HASIL PEMERINGKATAN
  // ======================================

  const finalRankTableBody =
    document.getElementById('finalRankTableBody');

  if (finalRankTableBody) {
    finalRankTableBody.innerHTML =
      results.sorted.map(r => `
        <tr>
          <td>
            <span class="badge badge-rank"
              style="font-size: 13px; padding: 6px 12px;">
              ${r.rank}
            </span>
          </td>
          <td style="font-weight: 600;">${r.nama}</td>
          <td>${r.V.toFixed(4)}</td>
          <td>
            ${r.rank <= 3
              ? '<span style="color: var(--success); font-weight: 600;">Prioritas Utama</span>'
              : 'Perlu Pemantauan'}
          </td>
        </tr>
      `).join('');
  }
}


// ==========================================
// 4. FITUR KALKULATOR MANUAL
// ==========================================

function runManualCalc(e) {
  e.preventDefault();

  // CEK STATUS IMPORT DATASET
  const isImported =
    localStorage.getItem('spk_saw_topsis_imported') === 'true';

  if (!isImported) {
    document.getElementById('manualResultArea').style.display = 'none';

    showToast(
      'Silakan import dataset terlebih dahulu sebelum menghitung!',
      'error'
    );

    return;
  }

  // Pastikan dataset tersedia
  if (!dataset || dataset.length === 0) {
    showToast('Dataset utama kosong!', 'error');
    return;
  }

  // Ambil nilai input C1 sampai C8
  const mVal = [];

  for (let i = 1; i <= 8; i++) {
    const value = document.getElementById(`mC${i}`).value;
    mVal.push(value.trim() === '' ? NaN : Number(value));
  }

  // Validasi input harus cocok dengan satu baris dataset
  const matchedDistrict = dataset.find(d =>
    d.nilai.length === 8 &&
    d.nilai.every((value, j) => Number(value) === mVal[j])
  );

  const invalidNotice = document.getElementById('manualInvalidNotice');

  if (!matchedDistrict) {
    if (invalidNotice) invalidNotice.style.display = 'block';

    document.getElementById('manualResultArea').style.display = 'none';

    showToast(
      'INVALID! Kombinasi nilai C1-C8 tidak cocok dengan satu kecamatan dalam dataset.',
      'error'
    );
    return;
  }

  if (invalidNotice) invalidNotice.style.display = 'none';

  // Pastikan hasil perhitungan utama tersedia
  if (!results) {
    showToast('Hasil perhitungan utama belum tersedia!', 'error');
    return;
  }

  // ======================================
  // PROSES PERHITUNGAN MANUAL
  // ======================================

  const m = KRITERIA.length;
  let sumDplus = 0;
  let sumDminus = 0;
  let detailHTML = '';

  for (let j = 0; j < m; j++) {
    const x = mVal[j];

    const col = dataset.map(d => Number(d.nilai[j]));
    const max = Math.max(...col);
    const min = Math.min(...col);

    // Normalisasi sesuai perhitungan utama saat ini
    let r = 0;

    if (KRITERIA[j].atribut === 'Benefit') {
      r = max !== 0 ? x / max : 0;
    } else {
      if (min === 0) {
        r = (min + 1) / (x + 1);
      } else {
        r = x !== 0 ? min / x : 0;
      }
    }

    const y = r * KRITERIA[j].bobot;

    const Aplus = results.Aplus[j];
    const Aminus = results.Aminus[j];

    sumDplus += Math.pow(y - Aplus, 2);
    sumDminus += Math.pow(y - Aminus, 2);

    detailHTML += `
      <tr>
        <td style="font-weight: 600;">
          ${KRITERIA[j].kode} (${KRITERIA[j].atribut})
        </td>
        <td>${x}</td>
        <td>
          ${KRITERIA[j].atribut === 'Benefit'
            ? 'Max: ' + max
            : 'Min: ' + min}
        </td>
        <td style="color: var(--primary); font-weight: 600;">
          ${r.toFixed(4)}
        </td>
        <td>${KRITERIA[j].bobot}</td>
        <td style="color: var(--success); font-weight: 600;">
          ${y.toFixed(4)}
        </td>
      </tr>
    `;
  }

  // ======================================
  // MENGHITUNG NILAI PREFERENSI MANUAL
  // ======================================

  const Dplus = Math.sqrt(sumDplus);
  const Dminus = Math.sqrt(sumDminus);

  const V = (Dplus + Dminus) === 0
    ? 0
    : Dminus / (Dplus + Dminus);

  // ======================================
  // MENGHITUNG PERINGKAT SELURUH KECAMATAN
  // ======================================

  const districtScores = dataset.map(d => {
    let distancePlus = 0;
    let distanceMinus = 0;

    for (let j = 0; j < m; j++) {
      const x = Number(d.nilai[j]);
      const col = dataset.map(item => Number(item.nilai[j]));
      const max = Math.max(...col);
      const min = Math.min(...col);

      let r = 0;

      if (KRITERIA[j].atribut === 'Benefit') {
        r = max !== 0 ? x / max : 0;
      } else {
        r = min === 0
          ? (min + 1) / (x + 1)
          : (x !== 0 ? min / x : 0);
      }

      const y = r * KRITERIA[j].bobot;

      distancePlus += Math.pow(y - results.Aplus[j], 2);
      distanceMinus += Math.pow(y - results.Aminus[j], 2);
    }

    const dp = Math.sqrt(distancePlus);
    const dm = Math.sqrt(distanceMinus);

    const preference = (dp + dm) === 0
      ? 0
      : dm / (dp + dm);

    return {
      nama: d.nama,
      nilai: preference
    };
  });

  // Urutkan dari nilai preferensi tertinggi
  districtScores.sort((a, b) => b.nilai - a.nilai);

  const ranking = districtScores.findIndex(
    d => d.nama === matchedDistrict.nama
  ) + 1;

  // ======================================
  // MENAMPILKAN HASIL
  // ======================================

  document.getElementById('manualDetailTableBody').innerHTML = detailHTML;
  document.getElementById('mDplus').textContent = Dplus.toFixed(4);
  document.getElementById('mDminus').textContent = Dminus.toFixed(4);
  document.getElementById('mV').textContent = V.toFixed(4);

  // Menampilkan nama kecamatan, peringkat, dan nilai preferensi
  document.getElementById('manualKecamatan').textContent =
    matchedDistrict.nama;

  document.getElementById('manualRanking').textContent =
    `Peringkat ke-${ranking} dari ${dataset.length} kecamatan`;

  document.getElementById('manualPreference').textContent =
    V.toFixed(4);

  document.getElementById('manualResultArea').style.display = 'block';

  showToast('Perhitungan berhasil! Nama dan peringkat kecamatan ditemukan.', 'success');

  document.getElementById('manualResultArea').scrollIntoView({
    behavior: 'smooth'
  });
}

// ==========================================
// 5. NAVIGASI & MODAL
// ==========================================
const PAGE_INFO = {
  dashboard: { title: 'Dashboard', sub: 'Ringkasan hasil pemeringkatan fasilitas kesehatan' },
  data: { title: 'Data & Kriteria', sub: 'Matriks keputusan dan konfigurasi bobot' },
  saw: { title: 'Normalisasi SAW', sub: 'Matriks R dan Matriks Terbobot Y' },
  topsis: { title: 'Perhitungan TOPSIS', sub: 'Solusi ideal, jarak D+ / D-, dan nilai preferensi' },
  hasil: { title: 'Hasil Akhir', sub: 'Pemeringkatan akhir seluruh kecamatan' },
  kalkulator: { title: 'Kalkulator Manual', sub: 'Uji perhitungan dengan input nilai Anda sendiri' }
};


function switchPage(pageId, btn) {
  const targetPage = document.getElementById(`page-${pageId}`);

  // Pastikan halaman tujuan tersedia
  if (!targetPage || !PAGE_INFO[pageId]) {
    console.error(`Halaman page-${pageId} tidak ditemukan.`);
    showToast(`Halaman ${pageId} tidak ditemukan.`, 'error');
    return;
  }

  // Sembunyikan semua halaman
  document.querySelectorAll('.page-section').forEach(el => {
    el.classList.remove('active');
  });

  // Tampilkan halaman yang dipilih
  targetPage.classList.add('active');

  // Perbarui tombol navigasi
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.remove('active');
  });

  if (btn) {
    btn.classList.add('active');
  }

  // Perbarui judul halaman
  const title = document.getElementById('pageTitle');
  const subtitle = document.getElementById('pageSubtitle');

  if (title) title.textContent = PAGE_INFO[pageId].title;
  if (subtitle) subtitle.textContent = PAGE_INFO[pageId].sub;

  // Tutup sidebar pada layar kecil
  if (window.innerWidth <= 768) {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.remove('open');
  }
}


function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function openModal() {
  document.getElementById('modalTitle').textContent = 'Tambah Kecamatan Baru';
  document.getElementById('editIndex').value = '-1';
  document.getElementById('dataForm').reset();
  document.getElementById('dataModal').classList.add('active');
}

function closeModal() {
  document.getElementById('dataModal').classList.remove('active');
}

function editData(index) {
  const d = dataset[index];
  document.getElementById('modalTitle').textContent = 'Edit Data Kecamatan';
  document.getElementById('editIndex').value = index;
  document.getElementById('inpName').value = d.nama;
  for (let i = 0; i < 8; i++) {
    document.getElementById(`inpC${i+1}`).value = d.nilai[i];
  }
  document.getElementById('dataModal').classList.add('active');
}

function deleteData(index) {
  if (confirm(`Hapus data ${dataset[index].nama}?`)) {
    dataset.splice(index, 1);
    saveToLocalStorage();
    updateUI();
    showToast('Data berhasil dihapus', 'success');
  }
}

function saveData(e) {
  e.preventDefault();
  const idx = parseInt(document.getElementById('editIndex').value);
  const nama = document.getElementById('inpName').value;
  const nilai = [];
  for (let i = 1; i <= 8; i++) {
    nilai.push(parseFloat(document.getElementById(`inpC${i}`).value));
  }

  if (idx >= 0) {
    dataset[idx] = { nama, nilai };
  } else {
    dataset.push({ nama, nilai });
  }

  saveToLocalStorage();
  updateUI();
  closeModal();
  showToast('Data berhasil disimpan!', 'success');
}

function showToast(msg, type) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(() => { t.className = ''; }, 3000);
}

// ==========================================
// 6. LOCAL STORAGE & CSV EXPORT
// ==========================================
function saveToLocalStorage() {
  localStorage.setItem('spk_saw_topsis_data', JSON.stringify(dataset));
}

function loadFromLocalStorage() {
  const saved = localStorage.getItem('spk_saw_topsis_data');

  if (saved) {
    try {
      dataset = JSON.parse(saved);

      if (!Array.isArray(dataset)) {
        throw new Error('Format dataset tidak valid');
      }
    } catch (e) {
      dataset = DEFAULT_DATA.map(d => ({
        nama: d.nama,
        nilai: [...d.nilai]
      }));
    }
  } else {
    dataset = DEFAULT_DATA.map(d => ({
      nama: d.nama,
      nilai: [...d.nilai]
    }));
  }
}

function resetData() {
  if (
    confirm(
      'Kembalikan ke data awal (15 Kecamatan)? ' +
      'Data yang Anda tambahkan akan hilang.'
    )
  ) {
    dataset = DEFAULT_DATA.map(d => ({
      nama: d.nama,
      nilai: [...d.nilai]
    }));

    // Hapus penanda bahwa CSV sudah pernah diimpor
    localStorage.removeItem('spk_saw_topsis_imported');

    saveToLocalStorage();
    updateUI();

    showToast('Data berhasil di-reset ke awal', 'success');
  }
}

function exportCSV() {
  if (dataset.length === 0) return;
  const headers = ['Kecamatan', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'];
  const rows = dataset.map(d => [d.nama, ...d.nilai].join(','));
  const csvContent = [headers.join(','), ...rows].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Dataset_SPK_SAW_TOPSIS.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Data berhasil diexport ke CSV', 'success');
}


// ==========================================
// IMPORT DATASET CSV
// ==========================================


function importCSV(event) {
  const file = event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = function(e) {
    try {
      const text = e.target.result
        .replace(/^\uFEFF/, '')
        .trim();

      // Membaca CSV, termasuk nilai yang menggunakan tanda kutip
      function parseCSVLine(line) {
        const result = [];
        let value = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
          const char = line[i];

          if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
              value += '"';
              i++;
            } else {
              inQuotes = !inQuotes;
            }
          } else if ((char === ',' || char === ';' || char === '\t') && !inQuotes) {
            result.push(value.trim());
            value = '';
          } else {
            value += char;
          }
        }

        result.push(value.trim());
        return result;
      }

      const lines = text
        .split(/\r?\n/)
        .filter(line => line.trim() !== '');

      const parsedRows = lines.map(parseCSVLine);

      // Cari baris header yang berisi Kecamatan
      const headerIndex = parsedRows.findIndex(row =>
        row.some(cell =>
          cell.replace(/^\uFEFF/, '').trim().toLowerCase() === 'kecamatan'
        )
      );

      if (headerIndex === -1) {
        throw new Error('Header Kecamatan tidak ditemukan.');
      }

      const headers = parsedRows[headerIndex].map(h =>
        h.replace(/^\uFEFF/, '').trim().toLowerCase()
      );

      const headerMap = {
        'kecamatan': 'nama',
        'kepadatan penduduk': 'C1',
        'jumlah tenaga medis': 'C2',
        'jumlah kelurahan yang memiliki sarana kesehatan rumah sakit': 'C3',
        'jumlah kelurahan yang memiliki rumah sakit bersalin': 'C4',
        'jumlah kelurahan yang memiliki poliklinik': 'C5',
        'jumlah kelurahan yang memiliki puskesmas': 'C6',
        'jumlah kelurahan yang memiliki puskesmas pembantu (pustu)': 'C7',
        'jumlah kelurahan yang memiliki apotek': 'C8',

        // Mendukung format header singkat juga
        'c1': 'C1',
        'c2': 'C2',
        'c3': 'C3',
        'c4': 'C4',
        'c5': 'C5',
        'c6': 'C6',
        'c7': 'C7',
        'c8': 'C8'
      };

      const required = [
        'nama', 'C1', 'C2', 'C3', 'C4',
        'C5', 'C6', 'C7', 'C8'
      ];

      const columnIndexes = {};

      headers.forEach((header, index) => {
        const key = headerMap[header];

        if (key) {
          columnIndexes[key] = index;
        }
      });

      const missing = required.filter(
        key => columnIndexes[key] === undefined
      );

      if (missing.length > 0) {
        throw new Error(
          'Kolom dataset tidak lengkap. Kolom yang belum ditemukan: ' +
          missing.join(', ')
        );
      }

      const importedData = [];

      for (let i = headerIndex + 1; i < parsedRows.length; i++) {
        const row = parsedRows[i];

        // Lewati baris kosong
        if (!row.some(cell => cell.trim() !== '')) continue;

        const nama = row[columnIndexes.nama]?.trim();

        if (!nama) continue;

        const nilai = [];

        for (let j = 1; j <= 8; j++) {
          const rawValue = row[columnIndexes['C' + j]]?.trim() ?? '';

          // Tanda "-" atau sel kosong dianggap 0
          const cleanedValue = rawValue.replace(/\./g, '');

          const number = cleanedValue === '' || cleanedValue === '-'
            ? 0
            : Number(cleanedValue);

          if (!Number.isFinite(number) || number < 0) {
            throw new Error(
              'Nilai tidak valid pada baris ' + (i + 1) +
              ', kolom C' + j
            );
          }

          nilai.push(number);
        }

        importedData.push({
          nama: nama,
          nilai: nilai
        });
      }

      if (importedData.length === 0) {
        throw new Error('Tidak ada data kecamatan yang ditemukan.');
      }

      if (!confirm(
        'Impor ' + importedData.length +
        ' data kecamatan dan mengganti dataset saat ini?'
      )) {
        event.target.value = '';
        return;
      }

      dataset = importedData;

      localStorage.setItem('spk_saw_topsis_imported', 'true');

      saveToLocalStorage();
      updateUI();

      showToast(
        'Berhasil mengimpor ' + importedData.length +
        ' data kecamatan!',
        'success'
      );

    } catch (error) {
      showToast(error.message, 'error');
    }

    event.target.value = '';
  };

  reader.onerror = function() {
    showToast('Gagal membaca file CSV.', 'error');
    event.target.value = '';
  };

  reader.readAsText(file);
}

// ==========================================
// 7. INISIALISASI
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage();
  updateUI();
});


document.addEventListener('DOMContentLoaded', function () {
  const datasetFile = document.getElementById('datasetFile');
  const selectedFileName = document.getElementById('selectedFileName');

  if (datasetFile && selectedFileName) {
    datasetFile.addEventListener('change', function () {
      if (this.files.length > 0) {
        selectedFileName.textContent =
          'File dipilih: ' + this.files[0].name;
      } else {
        selectedFileName.textContent =
          'Belum ada file yang dipilih';
      }
    });
  }
});
