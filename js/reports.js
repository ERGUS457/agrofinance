/**
 * reports.js - Laporan Keuangan: Laba Rugi, Neraca, & Arus Kas
 */

const ReportsPage = (() => {

  function render() {
    const now = new Date();
    const company = DB.Session.getCompany();

    return `
      <div class="content-area">
        <div class="flex justify-between items-center mb-2">
          <div>
            <h2 style="font-size:1.4rem">📊 Laporan Keuangan</h2>
            <p class="text-muted text-sm">Income Statement, Balance Sheet & Cash Flow</p>
          </div>
        </div>

        <div class="filter-bar" style="margin-bottom:1.5rem">
          <div>
            <label style="margin-bottom:0.25rem">Periode Laporan</label>
            <select id="report-period" onchange="ReportsPage.updatePeriod()">
              <option value="month">Per Bulan</option>
              <option value="year">Per Tahun</option>
            </select>
          </div>
          <div id="period-month-wrapper">
            <label style="margin-bottom:0.25rem">Bulan</label>
            <input type="month" id="report-month" 
              value="${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}">
          </div>
          <div id="period-year-wrapper" class="hidden">
            <label style="margin-bottom:0.25rem">Tahun</label>
            <input type="number" id="report-year" value="${now.getFullYear()}" min="2000" max="2100">
          </div>
          <button class="btn btn-primary btn-sm" onclick="ReportsPage.generateReports()" style="align-self:flex-end">
            📊 Generate Laporan
          </button>
          <button class="btn btn-accent btn-sm" onclick="ExportModule.downloadAllPDF()" style="align-self:flex-end">
            📄 Download PDF
          </button>
        </div>

        <div id="reports-container">
          ${renderAll(company.id, now.getFullYear(), now.getMonth() + 1, 'month')}
        </div>
      </div>
    `;
  }

  function updatePeriod() {
    const period = document.getElementById('report-period')?.value;
    document.getElementById('period-month-wrapper')?.classList.toggle('hidden', period === 'year');
    document.getElementById('period-year-wrapper')?.classList.toggle('hidden', period === 'month');
  }

  function generateReports() {
    const company = DB.Session.getCompany();
    const period = document.getElementById('report-period')?.value || 'month';
    let yr, mo;
    if (period === 'month') {
      const monthVal = document.getElementById('report-month')?.value;
      if (monthVal) { [yr, mo] = monthVal.split('-').map(Number); }
      else { const n = new Date(); yr = n.getFullYear(); mo = n.getMonth() + 1; }
    } else {
      yr = parseInt(document.getElementById('report-year')?.value) || new Date().getFullYear();
      mo = undefined;
    }
    document.getElementById('reports-container').innerHTML = renderAll(company.id, yr, mo, period);
  }

  function renderAll(companyId, year, month, period) {
    const summary = DB.Ledger.getSummary(companyId, year, month);
    const company = DB.Companies.getById(companyId);
    const periodLabel = period === 'month'
      ? `Bulan ${getMonthName(month)} ${year}`
      : `Tahun ${year}`;

    return `
      <div id="printable-reports">
        <div style="text-align:center;margin-bottom:2rem;padding:1.5rem;background:var(--bg-glass);border:1px solid var(--border-color);border-radius:var(--radius-lg)">
          <div style="font-size:2rem;margin-bottom:0.5rem">🌾</div>
          <h3 style="font-size:1.2rem;color:var(--color-primary-light)">${company?.name || 'Perusahaan'}</h3>
          <p class="text-muted text-sm">${company?.type || ''} · ${company?.address || ''}</p>
          <p class="text-sm" style="color:var(--color-accent);margin-top:0.25rem;font-weight:600">Laporan Keuangan — ${periodLabel}</p>
        </div>

        ${renderIncomeStatement(summary, company, periodLabel)}
        <div style="height:1.5rem"></div>
        ${renderBalanceSheet(summary, company, periodLabel)}
        <div style="height:1.5rem"></div>
        ${renderEquityStatement(summary, company, periodLabel)}
      </div>
    `;
  }

  function renderIncomeStatement(summary, company, periodLabel) {
    const revenue = summary.filter(a => a.type === 'revenue');
    const cogs = summary.filter(a => a.type === 'cogs');
    const expense = summary.filter(a => a.type === 'expense');

    const totalRevenue = revenue.reduce((s, a) => s + a.balance, 0);
    const totalCogs = cogs.reduce((s, a) => s + a.balance, 0);
    const grossProfit = totalRevenue - totalCogs;
    const totalExpense = expense.reduce((s, a) => s + a.balance, 0);
    const netProfit = grossProfit - totalExpense;

    return `
      <div class="card" id="income-statement">
        <div class="card-header">
          <div class="card-title">📈 Laporan Laba Rugi (Income Statement)</div>
          <span class="badge ${netProfit >= 0 ? 'badge-green' : 'badge-red'}">
            ${netProfit >= 0 ? '✅ Laba' : '❌ Rugi'}: ${formatCurrency(Math.abs(netProfit))}
          </span>
        </div>

        <div class="report-section">
          <div class="report-title">A. PENDAPATAN USAHA</div>
          ${revenue.length === 0 ? '<div class="report-row indent"><span class="text-muted">Belum ada pendapatan</span><span>-</span></div>' :
            revenue.map(a => `
              <div class="report-row indent">
                <span>${a.code} — ${a.name}</span>
                <span class="td-positive">${formatCurrency(a.balance)}</span>
              </div>
            `).join('')}
          <div class="report-row total">
            <span>Total Pendapatan</span>
            <span class="td-positive font-bold">${formatCurrency(totalRevenue)}</span>
          </div>
        </div>

        <div class="report-section">
          <div class="report-title">B. HARGA POKOK PENJUALAN / PRODUKSI</div>
          ${cogs.length === 0 ? '<div class="report-row indent"><span class="text-muted">Tidak ada HPP</span><span>-</span></div>' :
            cogs.map(a => `
              <div class="report-row indent">
                <span>${a.code} — ${a.name}</span>
                <span class="td-negative">(${formatCurrency(a.balance)})</span>
              </div>
            `).join('')}
          <div class="report-row total">
            <span>Total HPP</span>
            <span class="td-negative font-bold">(${formatCurrency(totalCogs)})</span>
          </div>
        </div>

        <div class="report-row grand-total">
          <span>🌾 LABA KOTOR (Gross Profit)</span>
          <span class="${grossProfit >= 0 ? 'td-positive' : 'td-negative'} font-bold" style="font-size:1.05rem">
            ${formatCurrency(grossProfit)}
          </span>
        </div>

        <div class="report-section" style="margin-top:1rem">
          <div class="report-title">C. BEBAN OPERASIONAL</div>
          ${expense.length === 0 ? '<div class="report-row indent"><span class="text-muted">Tidak ada beban</span><span>-</span></div>' :
            expense.map(a => `
              <div class="report-row indent">
                <span>${a.code} — ${a.name}</span>
                <span class="td-negative">(${formatCurrency(a.balance)})</span>
              </div>
            `).join('')}
          <div class="report-row total">
            <span>Total Beban</span>
            <span class="td-negative font-bold">(${formatCurrency(totalExpense)})</span>
          </div>
        </div>

        <div class="report-row grand-total ${netProfit >= 0 ? 'profit' : 'loss'}" style="margin-top:0.5rem">
          <span>🏆 LABA / RUGI BERSIH</span>
          <span class="font-bold" style="font-size:1.15rem">
            ${netProfit >= 0 ? '' : '('}${formatCurrency(Math.abs(netProfit))}${netProfit < 0 ? ')' : ''}
          </span>
        </div>
      </div>
    `;
  }

  function renderBalanceSheet(summary, company, periodLabel) {
    const assets = summary.filter(a => a.type === 'asset');
    const liabilities = summary.filter(a => a.type === 'liability');
    const equity = summary.filter(a => a.type === 'equity');
    const revenue = summary.filter(a => a.type === 'revenue');
    const cogs = summary.filter(a => a.type === 'cogs');
    const expense = summary.filter(a => a.type === 'expense');

    // Current Assets = code starts with 1-1
    const currentAssets = assets.filter(a => a.code.startsWith('1-1'));
    const fixedAssets = assets.filter(a => !a.code.startsWith('1-1'));

    const totalCurrentAssets = currentAssets.reduce((s, a) => s + a.balance, 0);
    const totalFixedAssets = fixedAssets.reduce((s, a) => s + a.balance, 0);
    const totalAssets = totalCurrentAssets + totalFixedAssets;

    // Liabilities
    const currentLiab = liabilities.filter(a => a.code.startsWith('2-1'));
    const longLiab = liabilities.filter(a => !a.code.startsWith('2-1'));
    const totalCurrentLiab = currentLiab.reduce((s, a) => s + a.balance, 0);
    const totalLongLiab = longLiab.reduce((s, a) => s + a.balance, 0);
    const totalLiab = totalCurrentLiab + totalLongLiab;

    // Equity
    const totalEquity = equity.reduce((s, a) => {
      if (a.normalBalance === 'debit') return s - a.balance;
      return s + a.balance;
    }, 0);
    const netProfit = (revenue.reduce((s, a) => s + a.balance, 0))
      - (cogs.reduce((s, a) => s + a.balance, 0))
      - (expense.reduce((s, a) => s + a.balance, 0));
    const totalEquityWithProfit = totalEquity + netProfit;
    const totalLiabEquity = totalLiab + totalEquityWithProfit;

    return `
      <div class="card" id="balance-sheet">
        <div class="card-header">
          <div class="card-title">⚖️ Neraca (Balance Sheet)</div>
          <span class="badge ${Math.abs(totalAssets - totalLiabEquity) < 1 ? 'badge-green' : 'badge-red'}">
            ${Math.abs(totalAssets - totalLiabEquity) < 1 ? '✅ Seimbang' : '⚠️ Perlu Dicek'}
          </span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:2rem">
          <!-- ASET -->
          <div>
            <div class="report-section">
              <div class="report-title">ASET LANCAR</div>
              ${currentAssets.map(a => `
                <div class="report-row indent">
                  <span class="text-sm">${a.name}</span>
                  <span class="td-positive">${formatCurrency(a.balance)}</span>
                </div>
              `).join('') || '<div class="report-row indent"><span class="text-muted text-sm">-</span></div>'}
              <div class="report-row total">
                <span>Total Aset Lancar</span>
                <span class="td-positive">${formatCurrency(totalCurrentAssets)}</span>
              </div>
            </div>
            <div class="report-section">
              <div class="report-title">ASET TETAP</div>
              ${fixedAssets.map(a => `
                <div class="report-row indent">
                  <span class="text-sm">${a.name}</span>
                  <span class="${a.balance >= 0 ? 'td-positive' : 'td-negative'}">${formatCurrency(a.balance)}</span>
                </div>
              `).join('') || '<div class="report-row indent"><span class="text-muted text-sm">-</span></div>'}
              <div class="report-row total">
                <span>Total Aset Tetap</span>
                <span class="td-positive">${formatCurrency(totalFixedAssets)}</span>
              </div>
            </div>
            <div class="report-row grand-total">
              <span>TOTAL ASET</span>
              <span class="td-positive font-bold" style="font-size:1.05rem">${formatCurrency(totalAssets)}</span>
            </div>
          </div>

          <!-- LIABILITAS & EKUITAS -->
          <div>
            <div class="report-section">
              <div class="report-title">LIABILITAS JANGKA PENDEK</div>
              ${currentLiab.map(a => `
                <div class="report-row indent">
                  <span class="text-sm">${a.name}</span>
                  <span class="td-negative">${formatCurrency(a.balance)}</span>
                </div>
              `).join('') || '<div class="report-row indent"><span class="text-muted text-sm">-</span></div>'}
              <div class="report-row total">
                <span>Total Liab. Jangka Pendek</span>
                <span class="td-negative">${formatCurrency(totalCurrentLiab)}</span>
              </div>
            </div>
            <div class="report-section">
              <div class="report-title">LIABILITAS JANGKA PANJANG</div>
              ${longLiab.map(a => `
                <div class="report-row indent">
                  <span class="text-sm">${a.name}</span>
                  <span class="td-negative">${formatCurrency(a.balance)}</span>
                </div>
              `).join('') || '<div class="report-row indent"><span class="text-muted text-sm">-</span></div>'}
              <div class="report-row total">
                <span>Total Liab. Jangka Panjang</span>
                <span class="td-negative">${formatCurrency(totalLongLiab)}</span>
              </div>
            </div>
            <div class="report-section">
              <div class="report-title">EKUITAS / MODAL</div>
              ${equity.map(a => `
                <div class="report-row indent">
                  <span class="text-sm">${a.name}</span>
                  <span class="td-positive">${formatCurrency(a.balance)}</span>
                </div>
              `).join('')}
              <div class="report-row indent">
                <span class="text-sm" style="font-style:italic">Laba/Rugi Periode Ini</span>
                <span class="${netProfit >= 0 ? 'td-positive' : 'td-negative'}">${formatCurrency(netProfit)}</span>
              </div>
              <div class="report-row total">
                <span>Total Ekuitas</span>
                <span class="td-positive">${formatCurrency(totalEquityWithProfit)}</span>
              </div>
            </div>
            <div class="report-row grand-total">
              <span>TOTAL LIAB + EKUITAS</span>
              <span class="td-positive font-bold" style="font-size:1.05rem">${formatCurrency(totalLiabEquity)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderEquityStatement(summary, company, periodLabel) {
    const equity = summary.filter(a => a.type === 'equity');
    const revenue = summary.filter(a => a.type === 'revenue');
    const cogs = summary.filter(a => a.type === 'cogs');
    const expense = summary.filter(a => a.type === 'expense');

    const netProfit = (revenue.reduce((s, a) => s + a.balance, 0))
      - (cogs.reduce((s, a) => s + a.balance, 0))
      - (expense.reduce((s, a) => s + a.balance, 0));

    const modal = equity.find(a => a.code === '3-1000');
    const prive = equity.find(a => a.code === '3-1100');
    const retained = equity.find(a => a.code === '3-2000');

    const modalVal = modal?.balance || 0;
    const priveVal = prive?.balance || 0;
    const retainedVal = retained?.balance || 0;
    const endingEquity = modalVal - priveVal + retainedVal + netProfit;

    return `
      <div class="card" id="equity-statement">
        <div class="card-header">
          <div class="card-title">🏛️ Laporan Perubahan Ekuitas</div>
        </div>

        <div class="report-section">
          <div class="report-row">
            <span>Modal Awal Periode</span>
            <span class="td-positive">${formatCurrency(modalVal)}</span>
          </div>
          <div class="report-row indent">
            <span>+ Laba / (Rugi) Bersih</span>
            <span class="${netProfit >= 0 ? 'td-positive' : 'td-negative'}">${formatCurrency(netProfit)}</span>
          </div>
          <div class="report-row indent">
            <span>+ Laba Ditahan</span>
            <span class="td-positive">${formatCurrency(retainedVal)}</span>
          </div>
          <div class="report-row indent">
            <span>− Penarikan Pemilik (Prive)</span>
            <span class="td-negative">(${formatCurrency(priveVal)})</span>
          </div>
        </div>
        <div class="report-row grand-total">
          <span>🏆 MODAL AKHIR PERIODE</span>
          <span class="${endingEquity >= 0 ? 'td-positive' : 'td-negative'} font-bold" style="font-size:1.05rem">
            ${formatCurrency(endingEquity)}
          </span>
        </div>
      </div>
    `;
  }

  function getMonthName(month) {
    const names = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return names[month] || '';
  }

  return { render, generateReports, updatePeriod };
})();
