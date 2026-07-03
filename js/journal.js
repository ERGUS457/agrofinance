/**
 * journal.js - Jurnal Umum (General Journal)
 */

const JournalPage = (() => {

  let currentItems = [];

  function render() {
    const company = DB.Session.getCompany();
    const now = new Date();
    const journals = DB.Journals.getAll(company.id).sort((a, b) => new Date(b.date) - new Date(a.date));

    return `
      <div class="content-area">
        <div class="flex justify-between items-center mb-2">
          <div>
            <h2 style="font-size:1.4rem">📒 Jurnal Umum</h2>
            <p class="text-muted text-sm">General Journal — ${journals.length} entri transaksi</p>
          </div>
          <button class="btn btn-primary" onclick="JournalPage.showForm()">+ Catat Transaksi</button>
        </div>

        <div class="filter-bar">
          <input type="month" id="journal-filter-month" 
            value="${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}"
            onchange="JournalPage.applyFilter()">
          <input type="text" id="journal-filter-search" placeholder="🔍 Cari deskripsi / nomor..."
            oninput="JournalPage.applyFilter()">
          <button class="btn btn-ghost btn-sm" onclick="JournalPage.clearFilter()">Tampilkan Semua</button>
        </div>

        <div class="card">
          <div id="journal-table">
            ${renderTable(journals, company.id)}
          </div>
        </div>
      </div>
    `;
  }

  function renderTable(journals, companyId) {
    if (journals.length === 0) {
      return `
        <div class="empty-state">
          <span class="empty-icon">📒</span>
          <h3>Belum Ada Transaksi</h3>
          <p>Catat transaksi pertama Anda dengan menekan tombol "+ Catat Transaksi"</p>
          <button class="btn btn-primary" onclick="JournalPage.showForm()">+ Catat Transaksi</button>
        </div>
      `;
    }

    const totalD = journals.reduce((s, j) => s + j.totalDebit, 0);
    const totalC = journals.reduce((s, j) => s + j.totalCredit, 0);

    return `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>No. Ref</th>
              <th>Deskripsi</th>
              <th>Akun</th>
              <th class="text-right">Debit (Rp)</th>
              <th class="text-right">Kredit (Rp)</th>
              <th style="text-align:center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${journals.map(j => `
              <tr>
                <td class="text-sm">${formatDate(j.date)}</td>
                <td><code class="font-mono text-sm" style="color:var(--color-primary)">${j.refNumber}</code></td>
                <td style="max-width:200px">
                  <div style="font-weight:500;color:var(--text-primary)">${j.description}</div>
                  <div class="text-sm text-muted">${j.items.length} item</div>
                </td>
                <td class="text-sm">
                  ${j.items.slice(0,2).map(i => `<div>${i.accountCode} - ${i.accountName}</div>`).join('')}
                  ${j.items.length > 2 ? `<div class="text-muted">+${j.items.length-2} lainnya</div>` : ''}
                </td>
                <td class="text-right td-debit">${formatCurrency(j.totalDebit)}</td>
                <td class="text-right td-credit">${formatCurrency(j.totalCredit)}</td>
                <td style="text-align:center">
                  <div class="flex gap-1" style="justify-content:center">
                    <button class="btn btn-ghost btn-icon btn-sm" title="Detail" onclick="JournalPage.showDetail('${j.id}')">👁️</button>
                    <button class="btn btn-ghost btn-icon btn-sm" title="Edit" onclick="JournalPage.showForm('${j.id}')">✏️</button>
                    <button class="btn btn-danger btn-icon btn-sm" title="Hapus" onclick="JournalPage.deleteJournal('${j.id}')">🗑️</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4" class="font-bold">TOTAL</td>
              <td class="text-right td-debit font-bold">${formatCurrency(totalD)}</td>
              <td class="text-right td-credit font-bold">${formatCurrency(totalC)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  }

  function applyFilter() {
    const company = DB.Session.getCompany();
    const monthVal = document.getElementById('journal-filter-month')?.value;
    const search = document.getElementById('journal-filter-search')?.value.toLowerCase() || '';
    let journals = DB.Journals.getAll(company.id);

    if (monthVal) {
      const [yr, mo] = monthVal.split('-').map(Number);
      journals = journals.filter(j => {
        const d = new Date(j.date);
        return d.getFullYear() === yr && d.getMonth() + 1 === mo;
      });
    }
    if (search) {
      journals = journals.filter(j =>
        j.description.toLowerCase().includes(search) ||
        j.refNumber.toLowerCase().includes(search)
      );
    }
    journals.sort((a, b) => new Date(b.date) - new Date(a.date));
    document.getElementById('journal-table').innerHTML = renderTable(journals, company.id);
  }

  function clearFilter() {
    const monthInput = document.getElementById('journal-filter-month');
    const searchInput = document.getElementById('journal-filter-search');
    if (monthInput) monthInput.value = '';
    if (searchInput) searchInput.value = '';
    applyFilter();
  }

  function showForm(editId = null) {
    const company = DB.Session.getCompany();
    const accounts = DB.Accounts.getAll(company.id).sort((a, b) => a.code.localeCompare(b.code));
    const editing = editId ? DB.Journals.getById(company.id, editId) : null;

    currentItems = editing ? editing.items.map(i => ({ ...i })) : [
      { id: 1, accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0 },
      { id: 2, accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0 },
    ];

    const today = new Date().toISOString().split('T')[0];
    const accOptions = accounts.map(a => `<option value="${a.id}" data-code="${a.code}" data-name="${a.name}">${a.code} - ${a.name}</option>`).join('');

    const html = `
      <div class="modal-overlay" id="journal-modal">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3 class="modal-title">📒 ${editing ? 'Edit' : 'Catat'} Transaksi Jurnal</h3>
            <button class="modal-close" onclick="document.getElementById('journal-modal').remove()">✕</button>
          </div>
          <form onsubmit="JournalPage.saveJournal(event,'${editId || ''}')">
            <div class="form-row">
              <div class="form-group">
                <label>Tanggal Transaksi *</label>
                <input type="date" id="j-date" value="${editing?.date || today}" required>
              </div>
              <div class="form-group">
                <label>No. Referensi</label>
                <input type="text" id="j-ref" value="${editing?.refNumber || ''}" placeholder="Auto-generate jika kosong">
              </div>
            </div>
            <div class="form-group">
              <label>Deskripsi / Keterangan Transaksi *</label>
              <input type="text" id="j-desc" value="${editing?.description || ''}" 
                placeholder="Cth: Pembelian pupuk urea untuk musim tanam" required>
            </div>

            <label style="margin-bottom:0.5rem;display:block">Detail Transaksi (Debit & Kredit) *</label>
            <div class="journal-items">
              <div class="journal-item-header">
                <div>Akun</div>
                <div>Keterangan</div>
                <div class="text-right">Debit (Rp)</div>
                <div class="text-right">Kredit (Rp)</div>
                <div></div>
              </div>
              <div id="journal-items-body">
                ${currentItems.map((item, idx) => renderItemRow(item, idx, accOptions)).join('')}
              </div>
            </div>
            <div class="flex gap-1 mb-2">
              <button type="button" class="btn btn-ghost btn-sm" onclick="JournalPage.addItemRow()">+ Tambah Baris</button>
            </div>
            <div class="journal-total" id="journal-totals">
              <div class="total-item">
                <span class="total-label">Total Debit</span>
                <span class="total-value debit-total" id="total-debit">Rp 0</span>
              </div>
              <div class="total-item">
                <span class="total-label">Total Kredit</span>
                <span class="total-value credit-total" id="total-credit">Rp 0</span>
              </div>
              <div class="total-item">
                <span class="total-label">Selisih</span>
                <span class="total-value" id="total-balance">Rp 0</span>
              </div>
            </div>
            <div id="j-error" class="alert alert-error hidden mt-1"></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" onclick="document.getElementById('journal-modal').remove()">Batal</button>
              <button type="submit" class="btn btn-primary">💾 ${editing ? 'Update' : 'Simpan'} Jurnal</button>
            </div>
          </form>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', html);
    setTimeout(() => updateTotals(), 100);

    // Hidden accounts data for JS
    window._accOptions = accOptions;
    window._accounts = accounts;
  }

  function renderItemRow(item, idx, accOptions) {
    return `
      <div class="journal-item-row" id="j-row-${idx}">
        <select onchange="JournalPage.onAccChange(this,${idx})" id="j-acc-${idx}">
          <option value="">-- Pilih Akun --</option>
          ${accOptions.replace(`value="${item.accountId}"`, `value="${item.accountId}" selected`)}
        </select>
        <input type="text" placeholder="Keterangan" id="j-note-${idx}" value="${item.note || ''}">
        <input type="number" min="0" step="1" placeholder="0" id="j-debit-${idx}" 
          value="${item.debit || ''}" oninput="JournalPage.updateTotals()" style="text-align:right">
        <input type="number" min="0" step="1" placeholder="0" id="j-credit-${idx}" 
          value="${item.credit || ''}" oninput="JournalPage.updateTotals()" style="text-align:right">
        <button type="button" class="btn btn-danger btn-icon btn-sm" onclick="JournalPage.removeItemRow(${idx})" title="Hapus">✕</button>
      </div>
    `;
  }

  function onAccChange(sel, idx) {
    const opt = sel.options[sel.selectedIndex];
    currentItems[idx] = currentItems[idx] || {};
    currentItems[idx].accountId = sel.value;
    currentItems[idx].accountCode = opt.dataset.code || '';
    currentItems[idx].accountName = opt.dataset.name || '';
  }

  function addItemRow() {
    const idx = currentItems.length;
    currentItems.push({ id: idx + 1, accountId: '', accountCode: '', accountName: '', debit: 0, credit: 0 });
    const body = document.getElementById('journal-items-body');
    body.insertAdjacentHTML('beforeend', renderItemRow(currentItems[idx], idx, window._accOptions));
    updateTotals();
  }

  function removeItemRow(idx) {
    const row = document.getElementById(`j-row-${idx}`);
    if (row) row.remove();
    currentItems[idx] = null;
    updateTotals();
  }

  function updateTotals() {
    let totalD = 0, totalC = 0;
    const body = document.getElementById('journal-items-body');
    if (!body) return;
    const rows = body.querySelectorAll('.journal-item-row');
    rows.forEach((row, i) => {
      const dEl = row.querySelector('[id^="j-debit-"]');
      const cEl = row.querySelector('[id^="j-credit-"]');
      totalD += parseFloat(dEl?.value || 0) || 0;
      totalC += parseFloat(cEl?.value || 0) || 0;
    });
    const bal = totalD - totalC;
    const balEl = document.getElementById('total-balance');
    document.getElementById('total-debit').textContent = formatCurrency(totalD);
    document.getElementById('total-credit').textContent = formatCurrency(totalC);
    if (balEl) {
      balEl.textContent = formatCurrency(Math.abs(bal));
      balEl.className = `total-value ${bal === 0 ? 'balance-ok' : 'balance-error'}`;
    }
  }

  function collectItems() {
    const body = document.getElementById('journal-items-body');
    if (!body) return [];
    const items = [];
    body.querySelectorAll('.journal-item-row').forEach((row, i) => {
      const accSel = row.querySelector('select');
      const noteEl = row.querySelector('input[type="text"]');
      const dEl = row.querySelector('[id^="j-debit-"]');
      const cEl = row.querySelector('[id^="j-credit-"]');
      if (!accSel?.value) return;
      const opt = accSel.options[accSel.selectedIndex];
      items.push({
        accountId: accSel.value,
        accountCode: opt.dataset.code || '',
        accountName: opt.dataset.name || '',
        note: noteEl?.value || '',
        debit: parseFloat(dEl?.value || 0) || 0,
        credit: parseFloat(cEl?.value || 0) || 0,
      });
    });
    return items;
  }

  function saveJournal(e, editId) {
    e.preventDefault();
    const errEl = document.getElementById('j-error');
    errEl.classList.add('hidden');

    const items = collectItems();
    if (items.length < 2) {
      errEl.innerHTML = '❌ Minimal 2 baris akun diperlukan!';
      errEl.classList.remove('hidden');
      return;
    }
    const totalD = items.reduce((s, i) => s + i.debit, 0);
    const totalC = items.reduce((s, i) => s + i.credit, 0);
    if (Math.abs(totalD - totalC) > 0.01) {
      errEl.innerHTML = `❌ Total Debit (${formatCurrency(totalD)}) ≠ Total Kredit (${formatCurrency(totalC)}). Jurnal harus seimbang!`;
      errEl.classList.remove('hidden');
      return;
    }

    const company = DB.Session.getCompany();
    const data = {
      date: document.getElementById('j-date').value,
      refNumber: document.getElementById('j-ref').value.trim() || undefined,
      description: document.getElementById('j-desc').value.trim(),
      items,
    };

    if (editId) {
      DB.Journals.update(company.id, editId, data);
      App.toast('success', '✅ Jurnal berhasil diperbarui!');
    } else {
      DB.Journals.create(company.id, data);
      App.toast('success', '✅ Transaksi jurnal berhasil dicatat!');
    }
    document.getElementById('journal-modal')?.remove();
    App.renderPage('journal');
  }

  function showDetail(id) {
    const company = DB.Session.getCompany();
    const j = DB.Journals.getById(company.id, id);
    if (!j) return;
    const html = `
      <div class="modal-overlay" id="jd-modal">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">📄 Detail Jurnal</h3>
            <button class="modal-close" onclick="document.getElementById('jd-modal').remove()">✕</button>
          </div>
          <div style="margin-bottom:1rem">
            <div class="flex justify-between mb-1">
              <span class="text-muted text-sm">Tanggal:</span>
              <strong>${formatDate(j.date)}</strong>
            </div>
            <div class="flex justify-between mb-1">
              <span class="text-muted text-sm">No. Referensi:</span>
              <code class="font-mono" style="color:var(--color-primary)">${j.refNumber}</code>
            </div>
            <div class="flex justify-between mb-1">
              <span class="text-muted text-sm">Deskripsi:</span>
              <strong style="max-width:60%;text-align:right">${j.description}</strong>
            </div>
          </div>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Akun</th>
                  <th>Keterangan</th>
                  <th class="text-right">Debit</th>
                  <th class="text-right">Kredit</th>
                </tr>
              </thead>
              <tbody>
                ${j.items.map(i => `
                  <tr>
                    <td><code class="font-mono text-sm">${i.accountCode}</code></td>
                    <td>${i.accountName}</td>
                    <td class="text-muted text-sm">${i.note || '-'}</td>
                    <td class="text-right td-debit">${i.debit ? formatCurrency(i.debit) : '-'}</td>
                    <td class="text-right td-credit">${i.credit ? formatCurrency(i.credit) : '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3">Total</td>
                  <td class="text-right td-debit">${formatCurrency(j.totalDebit)}</td>
                  <td class="text-right td-credit">${formatCurrency(j.totalCredit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" onclick="document.getElementById('jd-modal').remove()">Tutup</button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  }

  function deleteJournal(id) {
    if (!confirm('Hapus entri jurnal ini? Tindakan ini tidak dapat dibatalkan!')) return;
    const company = DB.Session.getCompany();
    DB.Journals.delete(company.id, id);
    App.toast('success', '🗑️ Entri jurnal berhasil dihapus!');
    App.renderPage('journal');
  }

  return { render, showForm, saveJournal, deleteJournal, showDetail, addItemRow, removeItemRow, updateTotals, onAccChange, applyFilter, clearFilter };
})();
