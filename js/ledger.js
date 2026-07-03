/**
 * ledger.js - Buku Besar & Neraca Saldo
 */

const LedgerPage = (() => {

  function render() {
    const company = DB.Session.getCompany();
    const now = new Date();
    const accounts = DB.Accounts.getAll(company.id).sort((a, b) => a.code.localeCompare(b.code));

    return `
      <div class="content-area">
        <div class="flex justify-between items-center mb-2">
          <div>
            <h2 style="font-size:1.4rem">📚 Buku Besar</h2>
            <p class="text-muted text-sm">General Ledger — rekap saldo per akun</p>
          </div>
        </div>

        <div class="filter-bar">
          <div>
            <label style="margin-bottom:0.25rem">Periode</label>
            <input type="month" id="ledger-month" 
              value="${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}"
              onchange="LedgerPage.loadLedger()">
          </div>
          <div>
            <label style="margin-bottom:0.25rem">Akun</label>
            <select id="ledger-account" onchange="LedgerPage.loadLedger()">
              <option value="">Semua Akun</option>
              ${accounts.map(a => `<option value="${a.id}">${a.code} - ${a.name}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-primary btn-sm" onclick="LedgerPage.loadLedger()" style="align-self:flex-end">🔍 Tampilkan</button>
        </div>

        <div id="ledger-content">
          ${renderTrialBalance(company.id, now.getFullYear(), now.getMonth() + 1)}
        </div>
      </div>
    `;
  }

  function loadLedger() {
    const company = DB.Session.getCompany();
    const monthVal = document.getElementById('ledger-month')?.value;
    const accountId = document.getElementById('ledger-account')?.value;
    let yr, mo;
    if (monthVal) {
      [yr, mo] = monthVal.split('-').map(Number);
    } else {
      const now = new Date();
      yr = now.getFullYear();
      mo = now.getMonth() + 1;
    }

    const container = document.getElementById('ledger-content');
    if (!container) return;

    if (accountId) {
      container.innerHTML = renderAccountLedger(company.id, accountId, yr, mo);
    } else {
      container.innerHTML = renderTrialBalance(company.id, yr, mo);
    }
  }

  function renderTrialBalance(companyId, year, month) {
    const summary = DB.Ledger.getSummary(companyId, year, month);
    const active = summary.filter(a => a.totalDebit > 0 || a.totalCredit > 0);

    if (active.length === 0) {
      return `
        <div class="card">
          <div class="empty-state">
            <span class="empty-icon">📊</span>
            <h3>Tidak Ada Data</h3>
            <p>Belum ada transaksi pada periode ini</p>
          </div>
        </div>
      `;
    }

    const totalD = active.reduce((s, a) => s + a.totalDebit, 0);
    const totalC = active.reduce((s, a) => s + a.totalCredit, 0);
    const balanced = Math.abs(totalD - totalC) < 0.01;

    const typeOrder = ['asset', 'liability', 'equity', 'revenue', 'cogs', 'expense'];
    const grouped = {};
    typeOrder.forEach(t => { grouped[t] = []; });
    active.forEach(a => { if (grouped[a.type]) grouped[a.type].push(a); });

    const typeLabels = {
      asset: '🏦 Aset', liability: '💳 Liabilitas',
      equity: '🏛️ Ekuitas', revenue: '📈 Pendapatan',
      cogs: '📦 HPP', expense: '📉 Beban'
    };

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">⚖️ Neraca Saldo (Trial Balance)</div>
          <span class="badge ${balanced ? 'badge-green' : 'badge-red'}">
            ${balanced ? '✅ Seimbang' : '❌ Tidak Seimbang'}
          </span>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Akun</th>
                <th>Tipe</th>
                <th class="text-right">Total Debit</th>
                <th class="text-right">Total Kredit</th>
                <th class="text-right">Saldo</th>
                <th>Normal</th>
              </tr>
            </thead>
            <tbody>
              ${typeOrder.map(type => grouped[type].length === 0 ? '' : `
                <tr>
                  <td colspan="7" style="background:rgba(16,185,129,0.05);padding:0.4rem 1rem;font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-dim)">
                    ${typeLabels[type]}
                  </td>
                </tr>
                ${grouped[type].map(a => `
                  <tr>
                    <td><code class="font-mono text-sm">${a.code}</code></td>
                    <td>${a.name}</td>
                    <td><span class="badge ${getTypeBadge(a.type)}">${getTypeLabel(a.type)}</span></td>
                    <td class="text-right td-debit">${a.totalDebit ? formatCurrency(a.totalDebit) : '-'}</td>
                    <td class="text-right td-credit">${a.totalCredit ? formatCurrency(a.totalCredit) : '-'}</td>
                    <td class="text-right font-bold ${a.balance >= 0 ? 'td-positive' : 'text-danger'}">${formatCurrency(Math.abs(a.balance))}</td>
                    <td><span class="badge ${a.normalBalance === 'debit' ? 'badge-blue' : 'badge-amber'}">${a.normalBalance === 'debit' ? 'D' : 'K'}</span></td>
                  </tr>
                `).join('')}
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" class="font-bold">TOTAL KESELURUHAN</td>
                <td class="text-right td-debit font-bold">${formatCurrency(totalD)}</td>
                <td class="text-right td-credit font-bold">${formatCurrency(totalC)}</td>
                <td class="text-right font-bold ${balanced ? 'td-positive' : 'text-danger'}">${formatCurrency(Math.abs(totalD - totalC))}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  function renderAccountLedger(companyId, accountId, year, month) {
    const account = DB.Accounts.getById(companyId, accountId);
    if (!account) return '<div class="alert alert-error">Akun tidak ditemukan</div>';

    const entries = DB.Ledger.getByAccount(companyId, accountId, year, month);

    if (entries.length === 0) {
      return `
        <div class="card">
          <div class="card-header">
            <div class="card-title">📖 ${account.code} - ${account.name}</div>
          </div>
          <div class="empty-state">
            <span class="empty-icon">📑</span>
            <h3>Tidak Ada Transaksi</h3>
            <p>Belum ada transaksi untuk akun ini pada periode tersebut</p>
          </div>
        </div>
      `;
    }

    const totalD = entries.reduce((s, e) => s + e.debit, 0);
    const totalC = entries.reduce((s, e) => s + e.credit, 0);
    const finalBalance = entries[entries.length - 1]?.balance || 0;

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            📖 <code class="font-mono" style="color:var(--color-primary)">${account.code}</code>
            — ${account.name}
            <span class="badge ${getTypeBadge(account.type)}">${getTypeLabel(account.type)}</span>
          </div>
          <span class="badge ${account.normalBalance === 'debit' ? 'badge-blue' : 'badge-amber'}">
            Normal: ${account.normalBalance === 'debit' ? 'Debit' : 'Kredit'}
          </span>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>No. Ref</th>
                <th>Deskripsi</th>
                <th class="text-right">Debit</th>
                <th class="text-right">Kredit</th>
                <th class="text-right">Saldo</th>
              </tr>
            </thead>
            <tbody>
              ${entries.map(e => `
                <tr>
                  <td class="text-sm">${formatDate(e.date)}</td>
                  <td><code class="font-mono text-sm" style="color:var(--color-primary)">${e.refNumber}</code></td>
                  <td>${e.description}</td>
                  <td class="text-right td-debit">${e.debit ? formatCurrency(e.debit) : '-'}</td>
                  <td class="text-right td-credit">${e.credit ? formatCurrency(e.credit) : '-'}</td>
                  <td class="text-right font-bold ${e.balance >= 0 ? 'td-positive' : 'text-danger'}">${formatCurrency(Math.abs(e.balance))}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" class="font-bold">TOTAL</td>
                <td class="text-right td-debit font-bold">${formatCurrency(totalD)}</td>
                <td class="text-right td-credit font-bold">${formatCurrency(totalC)}</td>
                <td class="text-right font-bold td-positive">${formatCurrency(Math.abs(finalBalance))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  function getTypeBadge(type) {
    const map = {
      asset: 'badge-blue', liability: 'badge-red', equity: 'badge-blue',
      revenue: 'badge-green', cogs: 'badge-amber', expense: 'badge-amber'
    };
    return map[type] || 'badge-blue';
  }

  function getTypeLabel(type) {
    const map = {
      asset: 'Aset', liability: 'Utang', equity: 'Modal',
      revenue: 'Pendapatan', cogs: 'HPP', expense: 'Beban'
    };
    return map[type] || type;
  }

  return { render, loadLedger };
})();
