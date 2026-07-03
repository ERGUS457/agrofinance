/**
 * accounts.js - Bagan Akun (Chart of Accounts)
 */

const AccountsPage = (() => {

  const TYPES = {
    asset: { label: 'Aset', icon: '🏦', cls: 'acc-asset', badge: 'badge-blue' },
    liability: { label: 'Liabilitas / Utang', icon: '💳', cls: 'acc-liability', badge: 'badge-red' },
    equity: { label: 'Ekuitas / Modal', icon: '🏛️', cls: 'acc-equity', badge: 'badge-blue' },
    revenue: { label: 'Pendapatan', icon: '📈', cls: 'acc-revenue', badge: 'badge-green' },
    cogs: { label: 'Harga Pokok', icon: '📦', cls: 'acc-cogs', badge: 'badge-amber' },
    expense: { label: 'Beban / Biaya', icon: '📉', cls: 'acc-expense', badge: 'badge-amber' },
  };

  function render() {
    const company = DB.Session.getCompany();
    const accounts = DB.Accounts.getAll(company.id).sort((a, b) => a.code.localeCompare(b.code));

    const grouped = {};
    Object.keys(TYPES).forEach(t => { grouped[t] = []; });
    accounts.forEach(a => { if (grouped[a.type]) grouped[a.type].push(a); });

    return `
      <div class="content-area">
        <div class="flex justify-between items-center mb-2">
          <div>
            <h2 style="font-size:1.4rem">📋 Bagan Akun</h2>
            <p class="text-muted text-sm">Chart of Accounts — ${accounts.length} akun terdaftar</p>
          </div>
          <div class="flex gap-1">
            <button class="btn btn-ghost btn-sm" onclick="AccountsPage.resetDefault()">🔄 Reset Default</button>
            <button class="btn btn-primary btn-sm" onclick="AccountsPage.showForm()">+ Tambah Akun</button>
          </div>
        </div>

        ${Object.entries(TYPES).map(([type, meta]) => `
          <div class="card mb-2">
            <div class="card-header">
              <div class="card-title">
                ${meta.icon} ${meta.label}
                <span class="badge ${meta.badge}">${grouped[type].length} akun</span>
              </div>
              <button class="btn btn-ghost btn-sm" onclick="AccountsPage.showForm('${type}')">+ Tambah</button>
            </div>
            ${grouped[type].length === 0 ? `
              <p class="text-muted text-sm text-center" style="padding:1rem">Belum ada akun ${meta.label}</p>
            ` : `
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Kode Akun</th>
                      <th>Nama Akun</th>
                      <th>Normal Balance</th>
                      <th>Keterangan</th>
                      <th style="text-align:center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${grouped[type].map(a => `
                      <tr>
                        <td><code class="font-mono ${meta.cls}" style="font-size:0.85rem">${a.code}</code></td>
                        <td class="font-bold" style="color:var(--text-primary)">${a.name}</td>
                        <td>
                          <span class="badge ${a.normalBalance === 'debit' ? 'badge-blue' : 'badge-amber'}">
                            ${a.normalBalance === 'debit' ? 'Debit' : 'Kredit'}
                          </span>
                        </td>
                        <td class="text-muted text-sm">${a.description || '-'}</td>
                        <td style="text-align:center">
                          <div class="flex gap-1" style="justify-content:center">
                            <button class="btn btn-ghost btn-icon btn-sm" title="Edit" onclick="AccountsPage.showForm('${type}','${a.id}')">✏️</button>
                            <button class="btn btn-danger btn-icon btn-sm" title="Hapus" onclick="AccountsPage.deleteAccount('${a.id}')">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `).join('')}
      </div>
    `;
  }

  function showForm(defaultType = 'asset', editId = null) {
    const company = DB.Session.getCompany();
    const editing = editId ? DB.Accounts.getById(company.id, editId) : null;

    const html = `
      <div class="modal-overlay" id="acc-modal">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">📋 ${editing ? 'Edit Akun' : 'Tambah Akun Baru'}</h3>
            <button class="modal-close" onclick="document.getElementById('acc-modal').remove()">✕</button>
          </div>
          <form onsubmit="AccountsPage.saveAccount(event,'${editId || ''}')">
            <div class="form-row">
              <div class="form-group">
                <label>Kode Akun *</label>
                <input type="text" id="acc-code" value="${editing?.code || ''}" 
                  placeholder="Cth: 1-1200" required>
              </div>
              <div class="form-group">
                <label>Tipe Akun *</label>
                <select id="acc-type" required onchange="AccountsPage.updateNormal()">
                  ${Object.entries(TYPES).map(([val, meta]) => `
                    <option value="${val}" ${(editing?.type || defaultType) === val ? 'selected' : ''}>
                      ${meta.icon} ${meta.label}
                    </option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Nama Akun *</label>
              <input type="text" id="acc-name" value="${editing?.name || ''}" 
                placeholder="Cth: Kas / Piutang Usaha" required>
            </div>
            <div class="form-group">
              <label>Normal Balance *</label>
              <select id="acc-normal" required>
                <option value="debit" ${(editing?.normalBalance || 'debit') === 'debit' ? 'selected' : ''}>Debit</option>
                <option value="credit" ${editing?.normalBalance === 'credit' ? 'selected' : ''}>Kredit</option>
              </select>
            </div>
            <div class="form-group">
              <label>Keterangan</label>
              <input type="text" id="acc-desc" value="${editing?.description || ''}" 
                placeholder="Keterangan tambahan (opsional)">
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" onclick="document.getElementById('acc-modal').remove()">Batal</button>
              <button type="submit" class="btn btn-primary">💾 ${editing ? 'Update' : 'Simpan'} Akun</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  }

  function updateNormal() {
    const type = document.getElementById('acc-type')?.value;
    const normalEl = document.getElementById('acc-normal');
    if (!normalEl) return;
    if (['asset', 'expense', 'cogs'].includes(type)) {
      normalEl.value = 'debit';
    } else {
      normalEl.value = 'credit';
    }
  }

  function saveAccount(e, editId) {
    e.preventDefault();
    const company = DB.Session.getCompany();
    const data = {
      code: document.getElementById('acc-code').value.trim(),
      name: document.getElementById('acc-name').value.trim(),
      type: document.getElementById('acc-type').value,
      normalBalance: document.getElementById('acc-normal').value,
      description: document.getElementById('acc-desc').value.trim(),
    };
    if (editId) {
      DB.Accounts.update(company.id, editId, data);
      App.toast('success', '✅ Akun berhasil diperbarui!');
    } else {
      DB.Accounts.create(company.id, data);
      App.toast('success', '✅ Akun berhasil ditambahkan!');
    }
    document.getElementById('acc-modal')?.remove();
    App.renderPage('accounts');
  }

  function deleteAccount(id) {
    if (!confirm('Hapus akun ini? Data transaksi terkait tidak akan terhapus.')) return;
    const company = DB.Session.getCompany();
    DB.Accounts.delete(company.id, id);
    App.toast('success', '🗑️ Akun berhasil dihapus!');
    App.renderPage('accounts');
  }

  function resetDefault() {
    if (!confirm('Reset semua akun ke default pertanian? Akun yang sudah ada akan tetap ada dan akun default ditambahkan kembali.')) return;
    const company = DB.Session.getCompany();
    DB.Accounts.seedDefault(company.id);
    App.toast('success', '🔄 Akun default pertanian berhasil dimuat ulang!');
    App.renderPage('accounts');
  }

  return { render, showForm, saveAccount, deleteAccount, updateNormal, resetDefault, TYPES };
})();
