/**
 * export.js - Export PDF, Export/Import JSON
 */

const ExportModule = (() => {

  // ---- PDF Download ----
  async function downloadAllPDF() {
    const company = DB.Session.getCompany();
    if (!company) return App.toast('error', 'Tidak ada sesi aktif!');

    App.toast('info', '⏳ Membuat PDF laporan keuangan...');

    // Try using jsPDF
    if (typeof window.jspdf === 'undefined' && typeof jsPDF === 'undefined') {
      // Fallback: print to PDF
      printReports();
      return;
    }

    try {
      const { jsPDF } = window.jspdf || { jsPDF: window.jsPDF };
      const doc = new jsPDF('p', 'mm', 'a4');
      const W = doc.internal.pageSize.getWidth();
      const now = new Date();

      // Get period from reports page
      const period = document.getElementById('report-period')?.value || 'month';
      let yr, mo, periodLabel;
      if (period === 'month') {
        const mv = document.getElementById('report-month')?.value;
        if (mv) { [yr, mo] = mv.split('-').map(Number); }
        else { yr = now.getFullYear(); mo = now.getMonth() + 1; }
        periodLabel = `${getMonthName(mo)} ${yr}`;
      } else {
        yr = parseInt(document.getElementById('report-year')?.value) || now.getFullYear();
        periodLabel = `Tahun ${yr}`;
      }

      const summary = DB.Ledger.getSummary(company.id, yr, mo);

      // Header
      doc.setFillColor(10, 22, 10);
      doc.rect(0, 0, W, 35, 'F');
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('AgroFinance', W / 2, 12, { align: 'center' });
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(255, 255, 255);
      doc.text(company.name, W / 2, 20, { align: 'center' });
      doc.setFontSize(9);
      doc.setTextColor(200, 200, 200);
      doc.text(`Laporan Keuangan — ${periodLabel}`, W / 2, 28, { align: 'center' });
      doc.text(`Dicetak: ${formatDate(now.toISOString())}`, W / 2, 33, { align: 'center' });

      let y = 45;

      // ---- LABA RUGI ----
      const revenue = summary.filter(a => a.type === 'revenue');
      const cogs = summary.filter(a => a.type === 'cogs');
      const expense = summary.filter(a => a.type === 'expense');
      const totalRevenue = revenue.reduce((s, a) => s + a.balance, 0);
      const totalCogs = cogs.reduce((s, a) => s + a.balance, 0);
      const grossProfit = totalRevenue - totalCogs;
      const totalExpense = expense.reduce((s, a) => s + a.balance, 0);
      const netProfit = grossProfit - totalExpense;

      // Section Title
      y = addSectionTitle(doc, 'LAPORAN LABA RUGI (INCOME STATEMENT)', y, W);

      // Revenue table
      const revenueRows = revenue.map(a => [a.code, a.name, '', formatCurrency(a.balance)]);
      revenueRows.push(['', 'Total Pendapatan', '', formatCurrency(totalRevenue)]);

      const cogsRows = cogs.map(a => [a.code, a.name, `(${formatCurrency(a.balance)})`, '']);
      cogsRows.push(['', 'Total HPP', `(${formatCurrency(totalCogs)})`, '']);
      cogsRows.push(['', 'LABA KOTOR', '', formatCurrency(grossProfit)]);

      const expRows = expense.map(a => [a.code, a.name, `(${formatCurrency(a.balance)})`, '']);
      expRows.push(['', 'Total Beban', `(${formatCurrency(totalExpense)})`, '']);

      const allIncomeRows = [
        ['', 'A. PENDAPATAN', '', ''],
        ...revenueRows,
        ['', 'B. HARGA POKOK PENJUALAN', '', ''],
        ...cogsRows,
        ['', 'C. BEBAN OPERASIONAL', '', ''],
        ...expRows,
        ['', netProfit >= 0 ? 'LABA BERSIH' : 'RUGI BERSIH', '', formatCurrency(Math.abs(netProfit))],
      ];

      doc.autoTable({
        startY: y,
        head: [['Kode', 'Keterangan', 'Debit', 'Kredit']],
        body: allIncomeRows,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [16, 185, 129], textColor: 255 },
        didParseCell: (data) => {
          if (data.row.raw[1]?.includes('Total') || data.row.raw[1]?.includes('LABA') || data.row.raw[1]?.includes('RUGI')) {
            data.cell.styles.fontStyle = 'bold';
          }
          if (data.row.raw[1]?.endsWith('KOTOR') || data.row.raw[1]?.includes('BERSIH')) {
            data.cell.styles.fillColor = [240, 253, 244];
            data.cell.styles.textColor = [5, 150, 105];
          }
        },
        margin: { left: 10, right: 10 },
      });

      y = doc.lastAutoTable.finalY + 10;

      // ---- NERACA ----
      if (y > 230) { doc.addPage(); y = 20; }
      y = addSectionTitle(doc, 'NERACA (BALANCE SHEET)', y, W);

      const assets = summary.filter(a => a.type === 'asset');
      const liabilities = summary.filter(a => a.type === 'liability');
      const equity = summary.filter(a => a.type === 'equity');
      const totalAssets = assets.reduce((s, a) => s + a.balance, 0);
      const totalLiab = liabilities.reduce((s, a) => s + a.balance, 0);
      const totalEq = equity.reduce((s, a) => {
        if (a.normalBalance === 'debit') return s - a.balance;
        return s + a.balance;
      }, 0) + netProfit;

      const balanceRows = [
        ['', 'ASET', '', ''],
        ...assets.map(a => [a.code, a.name, formatCurrency(a.balance), '']),
        ['', 'TOTAL ASET', formatCurrency(totalAssets), ''],
        ['', 'LIABILITAS', '', ''],
        ...liabilities.map(a => [a.code, a.name, '', formatCurrency(a.balance)]),
        ['', 'Total Liabilitas', '', formatCurrency(totalLiab)],
        ['', 'EKUITAS', '', ''],
        ...equity.map(a => [a.code, a.name, '', formatCurrency(a.balance)]),
        ['', 'Laba/Rugi Periode', '', formatCurrency(netProfit)],
        ['', 'Total Ekuitas', '', formatCurrency(totalEq)],
        ['', 'TOTAL LIABILITAS + EKUITAS', '', formatCurrency(totalLiab + totalEq)],
      ];

      doc.autoTable({
        startY: y,
        head: [['Kode', 'Keterangan', 'Aset', 'Liabilitas + Ekuitas']],
        body: balanceRows,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [5, 150, 105], textColor: 255 },
        didParseCell: (data) => {
          if (data.row.raw[1]?.startsWith('TOTAL') || data.row.raw[1]?.startsWith('ASET') || data.row.raw[1]?.startsWith('LIABILITAS') || data.row.raw[1]?.startsWith('EKUITAS')) {
            data.cell.styles.fontStyle = 'bold';
          }
        },
        margin: { left: 10, right: 10 },
      });

      // Footer
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        doc.text(`AgroFinance — ${company.name} | Halaman ${i} dari ${totalPages}`, W / 2, doc.internal.pageSize.getHeight() - 8, { align: 'center' });
        doc.text('Digenerate oleh AgroFinance PWA', W / 2, doc.internal.pageSize.getHeight() - 4, { align: 'center' });
      }

      doc.save(`LapKeu_${company.code}_${periodLabel.replace(/\s/g, '_')}.pdf`);
      App.toast('success', '✅ PDF berhasil diunduh!');
    } catch (err) {
      console.error('PDF error:', err);
      App.toast('warning', '⚠️ Menggunakan mode cetak browser...');
      printReports();
    }
  }

  function addSectionTitle(doc, title, y, W) {
    doc.setFillColor(16, 185, 129);
    doc.rect(10, y, W - 20, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(title, W / 2, y + 5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    return y + 12;
  }

  function printReports() {
    window.print();
  }

  // ---- Download Jurnal PDF ----
  async function downloadJournalPDF() {
    const company = DB.Session.getCompany();
    App.toast('info', '⏳ Membuat PDF jurnal...');

    try {
      const { jsPDF } = window.jspdf || { jsPDF: window.jsPDF };
      const doc = new jsPDF('l', 'mm', 'a4'); // landscape
      const W = doc.internal.pageSize.getWidth();
      const now = new Date();

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('JURNAL UMUM (GENERAL JOURNAL)', W / 2, 15, { align: 'center' });
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(company.name, W / 2, 22, { align: 'center' });
      doc.setFontSize(8);
      doc.text(`Dicetak: ${formatDate(now.toISOString())}`, W / 2, 28, { align: 'center' });

      const journals = DB.Journals.getAll(company.id).sort((a, b) => new Date(a.date) - new Date(b.date));
      const rows = [];
      journals.forEach(j => {
        j.items.forEach((item, idx) => {
          rows.push([
            idx === 0 ? formatDate(j.date) : '',
            idx === 0 ? j.refNumber : '',
            idx === 0 ? j.description : '',
            item.accountCode,
            item.accountName,
            item.debit ? formatCurrency(item.debit) : '-',
            item.credit ? formatCurrency(item.credit) : '-',
          ]);
        });
      });

      doc.autoTable({
        startY: 33,
        head: [['Tanggal', 'No. Ref', 'Keterangan', 'Kode', 'Nama Akun', 'Debit (Rp)', 'Kredit (Rp)']],
        body: rows,
        theme: 'striped',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [16, 185, 129], textColor: 255 },
        columnStyles: {
          5: { halign: 'right' },
          6: { halign: 'right' },
        },
        margin: { left: 10, right: 10 },
      });

      doc.save(`JurnalUmum_${company.code}.pdf`);
      App.toast('success', '✅ PDF Jurnal berhasil diunduh!');
    } catch (err) {
      App.toast('error', '❌ Gagal membuat PDF: ' + err.message);
    }
  }

  // ---- Export JSON ----
  function exportJSON() {
    const company = DB.Session.getCompany();
    const data = DB.ExportImport.exportAll(company.id);
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AgroFinance_${company.code}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    App.toast('success', '✅ Data berhasil diekspor ke JSON!');
  }

  // ---- Import JSON ----
  function importJSON() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          if (!data.accounts && !data.journals) {
            App.toast('error', '❌ File JSON tidak valid!');
            return;
          }
          const company = DB.Session.getCompany();
          if (confirm(`Import data dari file "${file.name}"?\n\nData yang ada akan ditimpa!`)) {
            DB.ExportImport.importData(company.id, data);
            App.toast('success', `✅ Data berhasil diimport! ${data.journals?.length || 0} jurnal, ${data.accounts?.length || 0} akun.`);
            App.renderPage('dashboard');
          }
        } catch (err) {
          App.toast('error', '❌ Gagal membaca file: ' + err.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  function getMonthName(month) {
    const names = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return names[month] || '';
  }

  return { downloadAllPDF, downloadJournalPDF, exportJSON, importJSON };
})();
