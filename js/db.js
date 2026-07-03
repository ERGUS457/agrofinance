/**
 * db.js - AgroFinance Database Layer (LocalStorage)
 * Semua operasi CRUD via LocalStorage
 */

const DB = (() => {

  const PREFIX = 'agrofinance_';

  // ---- Core Helpers ----
  function getKey(company, table) {
    return `${PREFIX}${company}_${table}`;
  }

  function read(company, table) {
    try {
      const raw = localStorage.getItem(getKey(company, table));
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function write(company, table, data) {
    localStorage.setItem(getKey(company, table), JSON.stringify(data));
  }

  function readGlobal(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function writeGlobal(key, data) {
    localStorage.setItem(PREFIX + key, JSON.stringify(data));
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  // ---- Companies ----
  const Companies = {
    getAll() {
      return readGlobal('companies') || [];
    },
    getById(id) {
      return this.getAll().find(c => c.id === id) || null;
    },
    getByCode(code) {
      return this.getAll().find(c => c.code === code.toUpperCase()) || null;
    },
    create(data) {
      const companies = this.getAll();
      const newCompany = {
        id: generateId(),
        code: data.code.toUpperCase(),
        name: data.name,
        type: data.type,
        address: data.address || '',
        phone: data.phone || '',
        email: data.email || '',
        fiscalYear: data.fiscalYear || new Date().getFullYear(),
        currency: data.currency || 'IDR',
        password: data.password,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      companies.push(newCompany);
      writeGlobal('companies', companies);
      return newCompany;
    },
    update(id, data) {
      const companies = this.getAll();
      const idx = companies.findIndex(c => c.id === id);
      if (idx === -1) return null;
      companies[idx] = { ...companies[idx], ...data, updatedAt: new Date().toISOString() };
      writeGlobal('companies', companies);
      return companies[idx];
    },
    delete(id) {
      const companies = this.getAll().filter(c => c.id !== id);
      writeGlobal('companies', companies);
    }
  };

  // ---- Session ----
  const Session = {
    get() {
      return readGlobal('session');
    },
    set(companyId) {
      writeGlobal('session', { companyId, loginAt: new Date().toISOString() });
    },
    clear() {
      localStorage.removeItem(PREFIX + 'session');
    },
    getCompany() {
      const s = this.get();
      if (!s) return null;
      return Companies.getById(s.companyId);
    }
  };

  // ---- Accounts (Chart of Accounts) ----
  const Accounts = {
    getAll(companyId) {
      return read(companyId, 'accounts');
    },
    getById(companyId, id) {
      return this.getAll(companyId).find(a => a.id === id) || null;
    },
    getByCode(companyId, code) {
      return this.getAll(companyId).find(a => a.code === code) || null;
    },
    getByType(companyId, type) {
      return this.getAll(companyId).filter(a => a.type === type);
    },
    create(companyId, data) {
      const accounts = this.getAll(companyId);
      const acc = {
        id: generateId(),
        code: data.code,
        name: data.name,
        type: data.type,         // asset|liability|equity|revenue|expense|cogs
        normalBalance: data.normalBalance || getDefaultNormal(data.type),
        description: data.description || '',
        isActive: true,
        createdAt: new Date().toISOString()
      };
      accounts.push(acc);
      write(companyId, 'accounts', accounts);
      return acc;
    },
    update(companyId, id, data) {
      const accounts = this.getAll(companyId);
      const idx = accounts.findIndex(a => a.id === id);
      if (idx === -1) return null;
      accounts[idx] = { ...accounts[idx], ...data, updatedAt: new Date().toISOString() };
      write(companyId, 'accounts', accounts);
      return accounts[idx];
    },
    delete(companyId, id) {
      const accounts = this.getAll(companyId).filter(a => a.id !== id);
      write(companyId, 'accounts', accounts);
    },
    seedDefault(companyId) {
      const defaultAccounts = [
        // ASSETS
        { code: '1-1100', name: 'Kas', type: 'asset', normalBalance: 'debit' },
        { code: '1-1110', name: 'Bank', type: 'asset', normalBalance: 'debit' },
        { code: '1-1200', name: 'Piutang Usaha', type: 'asset', normalBalance: 'debit' },
        { code: '1-1300', name: 'Persediaan Bibit', type: 'asset', normalBalance: 'debit' },
        { code: '1-1310', name: 'Persediaan Pupuk', type: 'asset', normalBalance: 'debit' },
        { code: '1-1320', name: 'Persediaan Pestisida', type: 'asset', normalBalance: 'debit' },
        { code: '1-1330', name: 'Persediaan Hasil Panen', type: 'asset', normalBalance: 'debit' },
        { code: '1-1400', name: 'Perlengkapan Pertanian', type: 'asset', normalBalance: 'debit' },
        { code: '1-1500', name: 'Biaya Dibayar Dimuka', type: 'asset', normalBalance: 'debit' },
        { code: '1-2100', name: 'Lahan Pertanian', type: 'asset', normalBalance: 'debit' },
        { code: '1-2200', name: 'Mesin & Peralatan Pertanian', type: 'asset', normalBalance: 'debit' },
        { code: '1-2210', name: 'Akumulasi Penyusutan Mesin', type: 'asset', normalBalance: 'credit' },
        { code: '1-2300', name: 'Kendaraan', type: 'asset', normalBalance: 'debit' },
        { code: '1-2310', name: 'Akumulasi Penyusutan Kendaraan', type: 'asset', normalBalance: 'credit' },
        // LIABILITIES
        { code: '2-1100', name: 'Utang Usaha', type: 'liability', normalBalance: 'credit' },
        { code: '2-1200', name: 'Utang Bank Jangka Pendek', type: 'liability', normalBalance: 'credit' },
        { code: '2-1300', name: 'Utang Gaji & Upah', type: 'liability', normalBalance: 'credit' },
        { code: '2-1400', name: 'Utang Pajak', type: 'liability', normalBalance: 'credit' },
        { code: '2-2100', name: 'Utang Bank Jangka Panjang', type: 'liability', normalBalance: 'credit' },
        { code: '2-2200', name: 'Utang Hipotek Lahan', type: 'liability', normalBalance: 'credit' },
        // EQUITY
        { code: '3-1000', name: 'Modal Pemilik / Modal Dasar', type: 'equity', normalBalance: 'credit' },
        { code: '3-1100', name: 'Prive (Penarikan Pemilik)', type: 'equity', normalBalance: 'debit' },
        { code: '3-2000', name: 'Laba Ditahan', type: 'equity', normalBalance: 'credit' },
        // REVENUE
        { code: '4-1000', name: 'Penjualan Hasil Panen', type: 'revenue', normalBalance: 'credit' },
        { code: '4-1100', name: 'Penjualan Bibit & Benih', type: 'revenue', normalBalance: 'credit' },
        { code: '4-2000', name: 'Pendapatan Sewa Lahan', type: 'revenue', normalBalance: 'credit' },
        { code: '4-9000', name: 'Pendapatan Lain-lain', type: 'revenue', normalBalance: 'credit' },
        // COGS
        { code: '5-1000', name: 'Harga Pokok Penjualan', type: 'cogs', normalBalance: 'debit' },
        { code: '5-1100', name: 'Biaya Bibit / Benih', type: 'cogs', normalBalance: 'debit' },
        { code: '5-1200', name: 'Biaya Pupuk', type: 'cogs', normalBalance: 'debit' },
        { code: '5-1300', name: 'Biaya Pestisida', type: 'cogs', normalBalance: 'debit' },
        { code: '5-1400', name: 'Biaya Tenaga Kerja Langsung', type: 'cogs', normalBalance: 'debit' },
        { code: '5-1500', name: 'Biaya Irigasi', type: 'cogs', normalBalance: 'debit' },
        // EXPENSES
        { code: '6-1000', name: 'Beban Gaji & Upah', type: 'expense', normalBalance: 'debit' },
        { code: '6-1100', name: 'Beban Sewa Lahan', type: 'expense', normalBalance: 'debit' },
        { code: '6-1200', name: 'Beban Listrik & Air', type: 'expense', normalBalance: 'debit' },
        { code: '6-1300', name: 'Beban BBM & Transportasi', type: 'expense', normalBalance: 'debit' },
        { code: '6-1400', name: 'Beban Penyusutan Mesin', type: 'expense', normalBalance: 'debit' },
        { code: '6-1500', name: 'Beban Penyusutan Kendaraan', type: 'expense', normalBalance: 'debit' },
        { code: '6-1600', name: 'Beban Pemeliharaan Alat', type: 'expense', normalBalance: 'debit' },
        { code: '6-1700', name: 'Beban Administrasi & Umum', type: 'expense', normalBalance: 'debit' },
        { code: '6-1800', name: 'Beban Asuransi', type: 'expense', normalBalance: 'debit' },
        { code: '6-1900', name: 'Beban Bunga Pinjaman', type: 'expense', normalBalance: 'debit' },
        { code: '6-9000', name: 'Beban Lain-lain', type: 'expense', normalBalance: 'debit' },
      ];
      defaultAccounts.forEach(a => this.create(companyId, a));
    }
  };

  function getDefaultNormal(type) {
    if (['asset', 'expense', 'cogs'].includes(type)) return 'debit';
    return 'credit';
  }

  // ---- Journal Entries ----
  const Journals = {
    getAll(companyId) {
      return read(companyId, 'journals');
    },
    getById(companyId, id) {
      return this.getAll(companyId).find(j => j.id === id) || null;
    },
    getByPeriod(companyId, year, month) {
      return this.getAll(companyId).filter(j => {
        const d = new Date(j.date);
        if (month !== undefined) {
          return d.getFullYear() === year && d.getMonth() + 1 === month;
        }
        return d.getFullYear() === year;
      });
    },
    create(companyId, data) {
      const journals = this.getAll(companyId);
      const entry = {
        id: generateId(),
        date: data.date,
        refNumber: data.refNumber || generateRefNumber(journals.length + 1),
        description: data.description,
        items: data.items, // [{accountId, accountCode, accountName, debit, credit}]
        totalDebit: data.items.reduce((s, i) => s + (i.debit || 0), 0),
        totalCredit: data.items.reduce((s, i) => s + (i.credit || 0), 0),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      journals.push(entry);
      write(companyId, 'journals', journals);
      return entry;
    },
    update(companyId, id, data) {
      const journals = this.getAll(companyId);
      const idx = journals.findIndex(j => j.id === id);
      if (idx === -1) return null;
      const updated = {
        ...journals[idx],
        ...data,
        totalDebit: data.items.reduce((s, i) => s + (i.debit || 0), 0),
        totalCredit: data.items.reduce((s, i) => s + (i.credit || 0), 0),
        updatedAt: new Date().toISOString()
      };
      journals[idx] = updated;
      write(companyId, 'journals', journals);
      return updated;
    },
    delete(companyId, id) {
      const journals = this.getAll(companyId).filter(j => j.id !== id);
      write(companyId, 'journals', journals);
    }
  };

  function generateRefNumber(seq) {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `JU-${y}${m}-${String(seq).padStart(4, '0')}`;
  }

  // ---- Ledger (computed from journals) ----
  const Ledger = {
    getByAccount(companyId, accountId, year, month) {
      const journals = month
        ? Journals.getByPeriod(companyId, year, month)
        : Journals.getByPeriod(companyId, year);
      const entries = [];
      journals.forEach(j => {
        j.items.forEach(item => {
          if (item.accountId === accountId) {
            entries.push({
              date: j.date,
              refNumber: j.refNumber,
              description: j.description,
              debit: item.debit || 0,
              credit: item.credit || 0
            });
          }
        });
      });
      entries.sort((a, b) => new Date(a.date) - new Date(b.date));
      // Compute running balance
      let balance = 0;
      const account = Accounts.getById(companyId, accountId);
      entries.forEach(e => {
        if (account && account.normalBalance === 'debit') {
          balance += (e.debit - e.credit);
        } else {
          balance += (e.credit - e.debit);
        }
        e.balance = balance;
      });
      return entries;
    },
    getSummary(companyId, year, month) {
      const accounts = Accounts.getAll(companyId);
      const journals = month
        ? Journals.getByPeriod(companyId, year, month)
        : Journals.getByPeriod(companyId, year);
      const summary = {};
      accounts.forEach(a => {
        summary[a.id] = { ...a, totalDebit: 0, totalCredit: 0, balance: 0 };
      });
      journals.forEach(j => {
        j.items.forEach(item => {
          if (summary[item.accountId]) {
            summary[item.accountId].totalDebit += item.debit || 0;
            summary[item.accountId].totalCredit += item.credit || 0;
            const acc = summary[item.accountId];
            if (acc.normalBalance === 'debit') {
              acc.balance = acc.totalDebit - acc.totalCredit;
            } else {
              acc.balance = acc.totalCredit - acc.totalDebit;
            }
          }
        });
      });
      return Object.values(summary);
    }
  };

  // ---- Export / Import ----
  const ExportImport = {
    exportAll(companyId) {
      const company = Companies.getById(companyId);
      return {
        exportDate: new Date().toISOString(),
        version: '1.0.0',
        company: { ...company, password: '***' },
        accounts: Accounts.getAll(companyId),
        journals: Journals.getAll(companyId),
      };
    },
    importData(companyId, data) {
      if (data.accounts) write(companyId, 'accounts', data.accounts);
      if (data.journals) write(companyId, 'journals', data.journals);
      return true;
    }
  };

  // ---- Public API ----
  return { Companies, Session, Accounts, Journals, Ledger, ExportImport, generateId };

})();
