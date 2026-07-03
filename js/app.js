/**
 * app.js - Main Application Controller & Router
 */

// ---- Global Utilities ----
function formatCurrency(amount) {
  if (isNaN(amount) || amount === null || amount === undefined) return 'Rp 0';
  return 'Rp ' + Math.abs(amount).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ---- App Controller ----
const App = (() => {

  const ROUTES = {
    auth: renderAuth,
    dashboard: renderDashboard,
    accounts: renderAccounts,
    journal: renderJournal,
    ledger: renderLedger,
    reports: renderReports,
    settings: renderSettings,
  };

  let currentPage = 'auth';

  function init() {
    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js')
        .then(() => console.log('SW registered'))
        .catch(e => console.log('SW failed:', e));
    }

    // PWA Install prompt
    let deferredPrompt;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      showInstallBanner(deferredPrompt);
    });

    // Check auth
    if (Auth.init()) {
      navigate('dashboard');
    } else {
      navigate('auth');
    }

    // Handle mobile sidebar
    document.addEventListener('click', (e) => {
      if (e.target.id === 'sidebar-overlay') {
        closeSidebar();
      }
    });
  }

  function navigate(page) {
    currentPage = page;
    renderPage(page);
  }

  function renderPage(page) {
    currentPage = page;
    const app = document.getElementById('app');
    if (!app) return;

    if (page === 'auth') {
      app.innerHTML = `<div id="page-auth" class="page active">${Auth.renderLoginForm()}</div>`;
      const sel = document.getElementById('login-company');
      const inp = document.getElementById('login-code');
      if (sel && inp) sel.addEventListener('change', () => { inp.value = sel.value; });
      return;
    }

    const company = DB.Session.getCompany();
    if (!company) { navigate('auth'); return; }

    const fn = ROUTES[page];
    const content = fn ? fn(company) : '<div class="content-area"><h2>Halaman tidak ditemukan</h2></div>';

    app.innerHTML = `
      <div class="sidebar-overlay" id="sidebar-overlay"></div>
      <div class="app-layout">
        ${renderSidebar(company, page)}
        <div class="main-content">
          ${renderTopBar(company, page)}
          ${content}
        </div>
      </div>
      <div class="toast-container" id="toast-container"></div>
    `;

    // Highlight active nav
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
  }

  function renderSidebar(company, page) {
    const navItems = [
      { page: 'dashboard', icon: '🏠', label: 'Dashboard' },
      { page: 'accounts', icon: '📋', label: 'Bagan Akun' },
      { page: 'journal', icon: '📒', label: 'Jurnal Umum' },
      { page: 'ledger', icon: '📚', label: 'Buku Besar' },
      { page: 'reports', icon: '📊', label: 'Laporan Keuangan' },
      { page: 'settings', icon: '⚙️', label: 'Pengaturan' },
    ];

    const journals = DB.Journals.getAll(company.id);
    const accounts = DB.Accounts.getAll(company.id);

    return `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-logo">
            <div class="logo-icon">🌾</div>
            <div class="logo-text">
              <h3>AgroFinance</h3>
              <span>Keuangan Pertanian</span>
            </div>
          </div>
          <div class="company-info">
            <div class="company-name">${company.name}</div>
            <div class="company-type">🌱 ${company.type}</div>
          </div>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-section">Menu Utama</div>
          ${navItems.slice(0, 1).map(item => `
            <div class="nav-item ${page === item.page ? 'active' : ''}" data-page="${item.page}" onclick="App.navigate('${item.page}')">
              <span class="nav-icon">${item.icon}</span>
              <span>${item.label}</span>
            </div>
          `).join('')}

          <div class="nav-section">Akuntansi</div>
          ${navItems.slice(1, 5).map(item => `
            <div class="nav-item ${page === item.page ? 'active' : ''}" data-page="${item.page}" onclick="App.navigate('${item.page}')">
              <span class="nav-icon">${item.icon}</span>
              <span>${item.label}</span>
              ${item.page === 'journal' && journals.length > 0 ? `<span class="nav-badge">${journals.length}</span>` : ''}
            </div>
          `).join('')}

          <div class="nav-section">Sistem</div>
          ${navItems.slice(5).map(item => `
            <div class="nav-item ${page === item.page ? 'active' : ''}" data-page="${item.page}" onclick="App.navigate('${item.page}')">
              <span class="nav-icon">${item.icon}</span>
              <span>${item.label}</span>
            </div>
          `).join('')}
        </nav>

        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">${company.code.slice(0, 2)}</div>
            <div class="user-details">
              <div class="user-name">${company.code}</div>
              <div class="user-role">${company.type}</div>
            </div>
          </div>
          <button class="btn btn-danger btn-sm btn-full" onclick="Auth.logout()">
            🚪 Keluar
          </button>
        </div>
      </aside>
    `;
  }

  function renderTopBar(company, page) {
    const titles = {
      dashboard: { title: 'Dashboard', subtitle: 'Ringkasan keuangan pertanian Anda' },
      accounts: { title: 'Bagan Akun', subtitle: 'Kelola chart of accounts' },
      journal: { title: 'Jurnal Umum', subtitle: 'Catat semua transaksi keuangan' },
      ledger: { title: 'Buku Besar', subtitle: 'General Ledger & Neraca Saldo' },
      reports: { title: 'Laporan Keuangan', subtitle: 'Laba Rugi, Neraca & Ekuitas' },
      settings: { title: 'Pengaturan', subtitle: 'Kelola data & profil perusahaan' },
    };
    const info = titles[page] || { title: page, subtitle: '' };

    return `
      <div class="top-bar">
        <div class="top-bar-left">
          <div class="hamburger" onclick="App.toggleSidebar()" id="hamburger">
            <span></span><span></span><span></span>
          </div>
          <div>
            <div class="page-title">${info.title}</div>
            <div class="page-subtitle">${info.subtitle}</div>
          </div>
        </div>
        <div class="top-bar-right">
          <div class="text-sm text-muted" id="clock-display"></div>
          <button class="btn btn-ghost btn-sm" onclick="App.navigate('journal')" title="Catat Transaksi">
            + Transaksi
          </button>
        </div>
      </div>
    `;
  }

  // ---- Page Renderers ----
  function renderAuth() { return ''; }

  function renderDashboard(company) {
    const journals = DB.Journals.getAll(company.id);
    const accounts = DB.Accounts.getAll(company.id);
    const now = new Date();
    const yr = now.getFullYear();
    const mo = now.getMonth() + 1;

    const summary = DB.Ledger.getSummary(company.id, yr, mo);
    const revenue = summary.filter(a => a.type === 'revenue').reduce((s, a) => s + a.balance, 0);
    const cogs = summary.filter(a => a.type === 'cogs').reduce((s, a) => s + a.balance, 0);
    const expense = summary.filter(a => a.type === 'expense').reduce((s, a) => s + a.balance, 0);
    const assets = summary.filter(a => a.type === 'asset').reduce((s, a) => s + a.balance, 0);
    const netProfit = revenue - cogs - expense;
    const monthJournals = DB.Journals.getByPeriod(company.id, yr, mo);

    // Monthly data for chart (last 6 months)
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(yr, mo - 1 - i, 1);
      const my = d.getFullYear();
      const mm = d.getMonth() + 1;
      const ms = DB.Ledger.getSummary(company.id, my, mm);
      const r = ms.filter(a => a.type === 'revenue').reduce((s, a) => s + a.balance, 0);
      const e = ms.filter(a => a.type === 'expense').reduce((s, a) => s + a.balance, 0) +
        ms.filter(a => a.type === 'cogs').reduce((s, a) => s + a.balance, 0);
      monthlyData.push({ month: getShortMonth(mm), revenue: r, expense: e });
    }

    const recentJournals = [...journals].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

    return `
      <div class="content-area">
        <div class="mb-2">
          <h2 style="font-size:1.4rem">Selamat Datang, 🌾 ${company.name}!</h2>
          <p class="text-muted text-sm">Periode: ${getMonthName(mo)} ${yr} · ${company.type}</p>
        </div>

        <div class="stats-grid">
          <div class="stat-card green">
            <span class="stat-icon">💰</span>
            <div class="stat-value">${formatCurrency(revenue)}</div>
            <div class="stat-label">Total Pendapatan Bulan Ini</div>
            <div class="stat-change positive">↑ Periode ${getMonthName(mo)} ${yr}</div>
          </div>
          <div class="stat-card ${netProfit >= 0 ? 'green' : 'red'}">
            <span class="stat-icon">${netProfit >= 0 ? '📈' : '📉'}</span>
            <div class="stat-value">${formatCurrency(Math.abs(netProfit))}</div>
            <div class="stat-label">${netProfit >= 0 ? 'Laba Bersih' : 'Rugi Bersih'} Bulan Ini</div>
            <div class="stat-change ${netProfit >= 0 ? 'positive' : 'negative'}">${netProfit >= 0 ? '✅ Untung' : '❌ Merugi'}</div>
          </div>
          <div class="stat-card blue">
            <span class="stat-icon">🏦</span>
            <div class="stat-value">${formatCurrency(assets)}</div>
            <div class="stat-label">Total Aset</div>
            <div class="stat-change positive">↑ Akumulatif</div>
          </div>
          <div class="stat-card amber">
            <span class="stat-icon">📉</span>
            <div class="stat-value">${formatCurrency(expense + cogs)}</div>
            <div class="stat-label">Total Beban & HPP Bulan Ini</div>
            <div class="stat-change negative">⬇ Pengeluaran</div>
          </div>
          <div class="stat-card purple">
            <span class="stat-icon">📒</span>
            <div class="stat-value">${monthJournals.length}</div>
            <div class="stat-label">Entri Jurnal Bulan Ini</div>
            <div class="stat-change positive">dari ${journals.length} total</div>
          </div>
        </div>

        <!-- Chart Area -->
        <div class="card mb-2">
          <div class="card-header">
            <div class="card-title">📊 Grafik Pendapatan vs Beban (6 Bulan)</div>
          </div>
          <div style="padding:1rem 0">
            ${renderBarChart(monthlyData)}
          </div>
        </div>

        <div class="recent-grid">
          <!-- Recent Journals -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">📒 Jurnal Terbaru</div>
              <button class="btn btn-ghost btn-sm" onclick="App.navigate('journal')">Lihat Semua →</button>
            </div>
            ${recentJournals.length === 0 ? `
              <div class="empty-state">
                <span class="empty-icon" style="font-size:2rem">📒</span>
                <p style="font-size:0.85rem">Belum ada transaksi</p>
                <button class="btn btn-primary btn-sm" onclick="JournalPage.showForm()">+ Catat Sekarang</button>
              </div>
            ` : `
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Tanggal</th><th>Keterangan</th><th class="text-right">Jumlah</th></tr>
                  </thead>
                  <tbody>
                    ${recentJournals.map(j => `
                      <tr>
                        <td class="text-sm">${formatDate(j.date)}</td>
                        <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${j.description}</td>
                        <td class="text-right td-debit text-sm">${formatCurrency(j.totalDebit)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>

          <!-- Account Summary -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">📋 Ringkasan Akun Aktif</div>
              <button class="btn btn-ghost btn-sm" onclick="App.navigate('ledger')">Buku Besar →</button>
            </div>
            ${summary.filter(a => a.balance !== 0).slice(0, 6).map(a => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.5rem 0;border-bottom:1px solid rgba(16,185,129,0.08)">
                <div>
                  <div class="text-sm font-bold">${a.name}</div>
                  <div class="text-sm text-muted">${a.code}</div>
                </div>
                <div class="${a.balance >= 0 ? 'td-positive' : 'td-negative'} text-sm font-bold">
                  ${formatCurrency(Math.abs(a.balance))}
                </div>
              </div>
            `).join('') || '<p class="text-muted text-sm text-center" style="padding:1rem">Belum ada saldo</p>'}
          </div>
        </div>
      </div>
    `;
  }

  function renderBarChart(data) {
    const maxVal = Math.max(...data.map(d => Math.max(d.revenue, d.expense)), 1);
    return `
      <div style="display:flex;align-items:flex-end;gap:12px;height:150px;padding:0 1rem">
        ${data.map(d => `
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
            <div style="flex:1;width:100%;display:flex;align-items:flex-end;gap:3px">
              <div style="flex:1;background:linear-gradient(180deg,#10b981,#059669);height:${Math.max(2,(d.revenue/maxVal)*100)}%;border-radius:3px 3px 0 0;transition:height 0.5s" title="Pendapatan: ${formatCurrency(d.revenue)}"></div>
              <div style="flex:1;background:linear-gradient(180deg,#f59e0b,#d97706);height:${Math.max(2,(d.expense/maxVal)*100)}%;border-radius:3px 3px 0 0;transition:height 0.5s" title="Beban: ${formatCurrency(d.expense)}"></div>
            </div>
            <div class="text-sm text-muted" style="font-size:0.65rem">${d.month}</div>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;gap:1.5rem;justify-content:center;margin-top:0.5rem">
        <div class="flex gap-1 items-center text-sm"><div style="width:12px;height:12px;background:#10b981;border-radius:2px"></div>Pendapatan</div>
        <div class="flex gap-1 items-center text-sm"><div style="width:12px;height:12px;background:#f59e0b;border-radius:2px"></div>Beban & HPP</div>
      </div>
    `;
  }

  function renderAccounts() { return AccountsPage.render(); }
  function renderJournal() { return JournalPage.render(); }
  function renderLedger() { return LedgerPage.render(); }
  function renderReports() { return ReportsPage.render(); }

  function renderSettings(company) {
    const allData = DB.ExportImport.exportAll(company.id);
    const storageUsed = JSON.stringify(allData).length;

    return `
      <div class="content-area">
        <h2 style="font-size:1.4rem;margin-bottom:1.5rem">⚙️ Pengaturan & Data</h2>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem">
          <!-- Profil Perusahaan -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">🏢 Profil Perusahaan</div>
            </div>
            <form onsubmit="App.saveProfile(event)">
              <div class="form-group">
                <label>Nama Perusahaan</label>
                <input type="text" id="s-name" value="${company.name}" required>
              </div>
              <div class="form-group">
                <label>Jenis Usaha</label>
                <select id="s-type">
                  ${['Tanaman Pangan','Hortikultura','Perkebunan','Peternakan','Perikanan','Agribisnis','Lainnya']
                    .map(t => `<option ${company.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Alamat</label>
                <input type="text" id="s-address" value="${company.address || ''}">
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Telepon</label>
                  <input type="text" id="s-phone" value="${company.phone || ''}">
                </div>
                <div class="form-group">
                  <label>Email</label>
                  <input type="email" id="s-email" value="${company.email || ''}">
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">💾 Simpan Profil</button>
            </form>
          </div>

          <!-- Data & Backup -->
          <div>
            <div class="card mb-2">
              <div class="card-header">
                <div class="card-title">💾 Backup & Restore</div>
              </div>
              <p class="text-sm text-muted mb-2">Ekspor seluruh data ke file JSON untuk backup, atau impor dari backup sebelumnya.</p>
              <div class="flex gap-1" style="flex-wrap:wrap">
                <button class="btn btn-primary btn-sm" onclick="ExportModule.exportJSON()">📤 Export JSON</button>
                <button class="btn btn-outline btn-sm" onclick="ExportModule.importJSON()">📥 Import JSON</button>
                <button class="btn btn-accent btn-sm" onclick="ExportModule.downloadAllPDF()">📄 Download PDF</button>
                <button class="btn btn-ghost btn-sm" onclick="ExportModule.downloadJournalPDF()">📒 PDF Jurnal</button>
              </div>
              <div class="mt-2 text-sm text-muted">
                💾 Ukuran data: ~${(storageUsed / 1024).toFixed(1)} KB
              </div>
            </div>

            <div class="card mb-2">
              <div class="card-header">
                <div class="card-title">🔐 Ganti Password</div>
              </div>
              <form onsubmit="App.changePassword(event)">
                <div class="form-group">
                  <label>Password Lama</label>
                  <input type="password" id="pw-old" placeholder="Password saat ini" required>
                </div>
                <div class="form-group">
                  <label>Password Baru</label>
                  <input type="password" id="pw-new" placeholder="Min 6 karakter" required minlength="6">
                </div>
                <div id="pw-error" class="alert alert-error hidden"></div>
                <button type="submit" class="btn btn-primary btn-sm">🔐 Ganti Password</button>
              </form>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">ℹ️ Informasi Sistem</div>
              </div>
              <div class="flex justify-between text-sm mb-1"><span class="text-muted">Versi Aplikasi:</span><strong>v1.0.0</strong></div>
              <div class="flex justify-between text-sm mb-1"><span class="text-muted">Kode Perusahaan:</span><strong>${company.code}</strong></div>
              <div class="flex justify-between text-sm mb-1"><span class="text-muted">Tahun Buku:</span><strong>${company.fiscalYear}</strong></div>
              <div class="flex justify-between text-sm mb-1"><span class="text-muted">Total Akun:</span><strong>${DB.Accounts.getAll(company.id).length}</strong></div>
              <div class="flex justify-between text-sm mb-1"><span class="text-muted">Total Jurnal:</span><strong>${DB.Journals.getAll(company.id).length}</strong></div>
              <div class="flex justify-between text-sm mb-1"><span class="text-muted">Terdaftar:</span><strong>${formatDate(company.createdAt)}</strong></div>
              <hr class="divider">
              <button class="btn btn-danger btn-sm btn-full" onclick="App.resetData()">⚠️ Reset Semua Data Perusahaan</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---- Settings Actions ----
  function saveProfile(e) {
    e.preventDefault();
    const company = DB.Session.getCompany();
    DB.Companies.update(company.id, {
      name: document.getElementById('s-name').value.trim(),
      type: document.getElementById('s-type').value,
      address: document.getElementById('s-address').value.trim(),
      phone: document.getElementById('s-phone').value.trim(),
      email: document.getElementById('s-email').value.trim(),
    });
    App.toast('success', '✅ Profil perusahaan berhasil diperbarui!');
    renderPage('settings');
  }

  function changePassword(e) {
    e.preventDefault();
    const company = DB.Session.getCompany();
    const oldPw = document.getElementById('pw-old').value;
    const newPw = document.getElementById('pw-new').value;
    const errEl = document.getElementById('pw-error');
    errEl.classList.add('hidden');

    function hashPassword(pwd) {
      let hash = 0;
      for (let i = 0; i < pwd.length; i++) {
        const char = pwd.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      return hash.toString(36);
    }

    if (company.password !== hashPassword(oldPw)) {
      errEl.innerHTML = '❌ Password lama tidak cocok!';
      errEl.classList.remove('hidden');
      return;
    }
    DB.Companies.update(company.id, { password: hashPassword(newPw) });
    App.toast('success', '✅ Password berhasil diubah!');
    e.target.reset();
  }

  function resetData() {
    if (!confirm('⚠️ PERHATIAN! Ini akan menghapus SEMUA data jurnal dan akun perusahaan ini!\n\nTindakan ini TIDAK BISA dibatalkan!\n\nLanjutkan?')) return;
    if (!confirm('Yakin? Semua data akan hilang permanen!')) return;
    const company = DB.Session.getCompany();
    localStorage.removeItem(`agrofinance_${company.id}_journals`);
    localStorage.removeItem(`agrofinance_${company.id}_accounts`);
    DB.Accounts.seedDefault(company.id);
    App.toast('success', '🔄 Data berhasil direset! Akun default telah dimuat.');
    renderPage('dashboard');
  }

  // ---- Toast ----
  function toast(type, message, duration = 4000) {
    const container = document.getElementById('toast-container') || createToastContainer();
    const id = 'toast-' + Date.now();
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.id = id;
    el.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-msg">${message}</span>
      <span class="toast-close" onclick="document.getElementById('${id}').remove()">✕</span>
    `;
    container.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  function createToastContainer() {
    const c = document.createElement('div');
    c.className = 'toast-container';
    c.id = 'toast-container';
    document.body.appendChild(c);
    return c;
  }

  // ---- Sidebar Mobile ----
  function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('visible');
  }

  function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay')?.classList.remove('visible');
  }

  // ---- PWA Install Banner ----
  function showInstallBanner(prompt) {
    const banner = document.createElement('div');
    banner.className = 'install-banner';
    banner.innerHTML = `
      <span style="font-size:1.5rem">📱</span>
      <div class="install-banner-text">
        <strong>Install AgroFinance</strong>
        <span>Akses lebih cepat dari home screen</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="installPWA()">Install</button>
      <button class="btn btn-ghost btn-sm" onclick="this.parentElement.remove()">✕</button>
    `;
    document.body.appendChild(banner);
    window.installPWA = () => {
      prompt.prompt();
      prompt.userChoice.then(() => banner.remove());
    };
    setTimeout(() => banner.remove(), 15000);
  }

  // ---- Clock ----
  function startClock() {
    setInterval(() => {
      const el = document.getElementById('clock-display');
      if (el) {
        const now = new Date();
        el.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      }
    }, 1000);
  }

  function getMonthName(month) {
    const names = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return names[month] || '';
  }

  function getShortMonth(month) {
    const names = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
    return names[month] || '';
  }

  return { init, navigate, renderPage, toast, toggleSidebar, saveProfile, changePassword, resetData };
})();

// ---- Boot ----
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
