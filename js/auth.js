/**
 * auth.js - Registrasi & Login Perusahaan Pertanian
 */

const Auth = (() => {

  function hashPassword(pwd) {
    // Simple hash untuk demo (produksi gunakan bcrypt/crypto)
    let hash = 0;
    for (let i = 0; i < pwd.length; i++) {
      const char = pwd.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  function renderRegisterForm() {
    return `
      <div class="auth-wrapper">
        <div class="auth-container">
          <div class="auth-logo">
            <div class="logo-icon">🌾</div>
            <h1>AgroFinance</h1>
            <p>Sistem Keuangan Pertanian Digital</p>
          </div>
          <div class="auth-card">
            <div class="auth-tabs">
              <div class="auth-tab" id="tab-login" onclick="Auth.showLogin()">Masuk</div>
              <div class="auth-tab active" id="tab-register">Daftar Perusahaan</div>
            </div>
            <form id="register-form" onsubmit="Auth.handleRegister(event)">
              <div class="form-row">
                <div class="form-group">
                  <label>Kode Perusahaan *</label>
                  <input type="text" id="reg-code" placeholder="Cth: TANI001" required maxlength="10"
                    style="text-transform:uppercase">
                </div>
                <div class="form-group">
                  <label>Tahun Buku *</label>
                  <input type="number" id="reg-fiscal" value="${new Date().getFullYear()}" required min="2000" max="2100">
                </div>
              </div>
              <div class="form-group">
                <label>Nama Perusahaan / Usaha Pertanian *</label>
                <input type="text" id="reg-name" placeholder="Cth: UD. Tani Makmur Sejahtera" required>
              </div>
              <div class="form-group">
                <label>Jenis Usaha Pertanian *</label>
                <select id="reg-type" required>
                  <option value="">-- Pilih Jenis Usaha --</option>
                  <option value="Tanaman Pangan">Tanaman Pangan (Padi, Jagung, dll)</option>
                  <option value="Hortikultura">Hortikultura (Sayuran, Buah-buahan)</option>
                  <option value="Perkebunan">Perkebunan (Sawit, Karet, Kopi, dll)</option>
                  <option value="Peternakan">Peternakan (Sapi, Ayam, dll)</option>
                  <option value="Perikanan">Perikanan / Budidaya</option>
                  <option value="Agribisnis">Agribisnis Terpadu</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div class="form-group">
                <label>Alamat Usaha</label>
                <input type="text" id="reg-address" placeholder="Jl. Sawah No. 1, Desa...">
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>No. Telepon</label>
                  <input type="tel" id="reg-phone" placeholder="08xx-xxxx-xxxx">
                </div>
                <div class="form-group">
                  <label>Email</label>
                  <input type="email" id="reg-email" placeholder="tani@email.com">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Password *</label>
                  <input type="password" id="reg-password" placeholder="Min 6 karakter" required minlength="6">
                </div>
                <div class="form-group">
                  <label>Konfirmasi Password *</label>
                  <input type="password" id="reg-confirm" placeholder="Ulangi password" required>
                </div>
              </div>
              <div id="reg-error" class="alert alert-error hidden"></div>
              <button type="submit" class="btn btn-primary btn-full btn-lg" id="reg-btn">
                🌱 Daftarkan Perusahaan
              </button>
            </form>
            <p class="text-center text-sm text-muted mt-2">
              Sudah punya akun? <a href="#" onclick="Auth.showLogin()">Masuk sekarang</a>
            </p>
          </div>
        </div>
      </div>
    `;
  }

  function renderLoginForm() {
    const companies = DB.Companies.getAll();
    return `
      <div class="auth-wrapper">
        <div class="auth-container">
          <div class="auth-logo">
            <div class="logo-icon">🌾</div>
            <h1>AgroFinance</h1>
            <p>Sistem Keuangan Pertanian Digital</p>
          </div>
          <div class="auth-card">
            <div class="auth-tabs">
              <div class="auth-tab active" id="tab-login">Masuk</div>
              <div class="auth-tab" id="tab-register" onclick="Auth.showRegister()">Daftar Perusahaan</div>
            </div>
            ${companies.length === 0 ? `
              <div class="alert alert-info">
                ℹ️ Belum ada perusahaan terdaftar. Silakan daftar terlebih dahulu.
              </div>
            ` : ''}
            <form id="login-form" onsubmit="Auth.handleLogin(event)">
              ${companies.length > 0 ? `
              <div class="form-group">
                <label>Pilih Perusahaan</label>
                <select id="login-company">
                  <option value="">-- Pilih atau ketik kode --</option>
                  ${companies.map(c => `<option value="${c.code}">${c.name} (${c.code})</option>`).join('')}
                </select>
              </div>
              ` : ''}
              <div class="form-group">
                <label>Kode Perusahaan *</label>
                <input type="text" id="login-code" placeholder="Cth: TANI001" required
                  style="text-transform:uppercase">
              </div>
              <div class="form-group">
                <label>Password *</label>
                <input type="password" id="login-password" placeholder="Masukkan password" required>
              </div>
              <div id="login-error" class="alert alert-error hidden"></div>
              <button type="submit" class="btn btn-primary btn-full btn-lg" id="login-btn">
                🔑 Masuk ke Aplikasi
              </button>
            </form>
            <p class="text-center text-sm text-muted mt-2">
              Belum punya akun? <a href="#" onclick="Auth.showRegister()">Daftar perusahaan</a>
            </p>
          </div>
          ${companies.length > 0 ? `
          <p class="text-center text-sm text-muted mt-2">
            📊 ${companies.length} perusahaan terdaftar di perangkat ini
          </p>
          ` : ''}
        </div>
      </div>
    `;
  }

  function showLogin() {
    const page = document.getElementById('page-auth');
    if (page) page.innerHTML = renderLoginForm();
    // Auto-fill from select
    const sel = document.getElementById('login-company');
    const inp = document.getElementById('login-code');
    if (sel && inp) {
      sel.addEventListener('change', () => { inp.value = sel.value; });
    }
  }

  function showRegister() {
    const page = document.getElementById('page-auth');
    if (page) page.innerHTML = renderRegisterForm();
  }

  function handleRegister(e) {
    e.preventDefault();
    const errEl = document.getElementById('reg-error');
    errEl.classList.add('hidden');

    const code = document.getElementById('reg-code').value.trim().toUpperCase();
    const name = document.getElementById('reg-name').value.trim();
    const type = document.getElementById('reg-type').value;
    const address = document.getElementById('reg-address').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const fiscal = parseInt(document.getElementById('reg-fiscal').value);
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (password !== confirm) {
      showError(errEl, '❌ Password dan konfirmasi tidak cocok!');
      return;
    }
    if (DB.Companies.getByCode(code)) {
      showError(errEl, `❌ Kode perusahaan "${code}" sudah digunakan!`);
      return;
    }

    const btn = document.getElementById('reg-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Mendaftar...';

    setTimeout(() => {
      const company = DB.Companies.create({
        code, name, type, address, phone, email,
        fiscalYear: fiscal,
        password: hashPassword(password)
      });
      DB.Accounts.seedDefault(company.id);
      DB.Session.set(company.id);
      App.toast('success', `🎉 Perusahaan "${name}" berhasil didaftarkan!`);
      App.navigate('dashboard');
    }, 500);
  }

  function handleLogin(e) {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.classList.add('hidden');

    const code = document.getElementById('login-code').value.trim().toUpperCase();
    const password = document.getElementById('login-password').value;

    const company = DB.Companies.getByCode(code);
    if (!company) {
      showError(errEl, `❌ Kode perusahaan "${code}" tidak ditemukan!`);
      return;
    }
    if (company.password !== hashPassword(password)) {
      showError(errEl, '❌ Password salah!');
      return;
    }

    const btn = document.getElementById('login-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Masuk...';

    setTimeout(() => {
      DB.Session.set(company.id);
      App.toast('success', `👋 Selamat datang, ${company.name}!`);
      App.navigate('dashboard');
    }, 400);
  }

  function showError(el, msg) {
    el.innerHTML = msg;
    el.classList.remove('hidden');
  }

  function logout() {
    if (!confirm('Yakin ingin keluar dari aplikasi?')) return;
    DB.Session.clear();
    App.navigate('auth');
    App.toast('info', '👋 Anda telah keluar dari aplikasi.');
  }

  function init() {
    const session = DB.Session.get();
    if (session && DB.Companies.getById(session.companyId)) {
      return true; // logged in
    }
    return false;
  }

  return { showLogin, showRegister, handleLogin, handleRegister, logout, init, renderLoginForm };
})();
