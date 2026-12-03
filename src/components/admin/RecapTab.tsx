'use client';

import React, { useState, useMemo } from 'react';
import { supabase, formatRupiah } from '@/lib/supabase';
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  DollarSign,
  Scissors,
  Award,
  Printer,
  Save,
  BarChart3,
  Banknote,
  QrCode,
  Building2,
  Receipt,
} from 'lucide-react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

interface Transaction {
  id: string;
  customer_name: string;
  barber_name: string;
  items: CartItem[];
  discount?: number;
  total: number;
  payment_method: string;
  cash_received?: number;
  change_amount?: number;
  created_at?: string;
}

interface Barber {
  id: string;
  name: string;
}

interface RecapTabProps {
  todayStr: string;
  transactions: Transaction[];
  barbers: Barber[];
  setTrxPrint: (trx: Transaction) => void;
  notify?: (msg: string) => void;
}

const PERIOD_TABS: { id: 'today' | 'month' | 'all' | 'custom'; label: string }[] = [
  { id: 'today', label: 'Hari Ini' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'all', label: 'Semua' },
  { id: 'custom', label: 'Tanggal' },
];

export default function RecapTab({
  todayStr,
  transactions,
  barbers,
  setTrxPrint,
  notify,
}: RecapTabProps) {
  const [period, setPeriod] = useState<'today' | 'month' | 'all' | 'custom'>('today');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [commissionRate, setCommissionRate] = useState<number>(50);
  const [savingClosing, setSavingClosing] = useState(false);

  const periodLabel = useMemo(() => {
    if (period === 'today') return `Harian (${todayStr})`;
    if (period === 'month') return `Bulanan (${(todayStr || '').slice(0, 7)})`;
    if (period === 'custom') return `Periode ${startDate} s/d ${endDate}`;
    return 'Semua Waktu';
  }, [period, todayStr, startDate, endDate]);

  // Filter transaksi sesuai periode
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const trxDate = t.created_at
        ? new Date(t.created_at).toLocaleDateString('en-CA')
        : '';

      if (period === 'all') return true;
      if (period === 'today') return trxDate === todayStr;
      if (period === 'month') {
        const currentMonth = (todayStr || '').slice(0, 7);
        return trxDate.startsWith(currentMonth);
      }
      if (period === 'custom') {
        if (startDate && trxDate < startDate) return false;
        if (endDate && trxDate > endDate) return false;
        return true;
      }
      return true;
    });
  }, [transactions, period, todayStr, startDate, endDate]);

  // Ringkasan Keuangan & Metode Bayar
  const financeSummary = useMemo(() => {
    let totalGross = 0;
    let totalDiscount = 0;
    let cashTotal = 0;
    let qrisTotal = 0;
    let transferTotal = 0;

    filteredTransactions.forEach((t) => {
      const total = Number(t.total || 0);
      totalGross += total;
      totalDiscount += Number(t.discount || 0);

      if (t.payment_method === 'Cash') cashTotal += total;
      else if (t.payment_method === 'QRIS') qrisTotal += total;
      else if (t.payment_method === 'Transfer') transferTotal += total;
    });

    const totalBarberShare = Math.round((totalGross * commissionRate) / 100);
    const totalShopNet = totalGross - totalBarberShare;

    return {
      totalGross,
      totalDiscount,
      cashTotal,
      qrisTotal,
      transferTotal,
      totalBarberShare,
      totalShopNet,
      count: filteredTransactions.length,
    };
  }, [filteredTransactions, commissionRate]);

  // Rekap Performa & Bagi Hasil per Kapster
  const barberRecap = useMemo(() => {
    const map: Record<
      string,
      { name: string; trxCount: number; itemCount: number; revenue: number }
    > = {};

    barbers.forEach((b) => {
      map[b.name] = { name: b.name, trxCount: 0, itemCount: 0, revenue: 0 };
    });

    filteredTransactions.forEach((t) => {
      const bName = t.barber_name || 'Admin Azka';
      if (!map[bName]) {
        map[bName] = { name: bName, trxCount: 0, itemCount: 0, revenue: 0 };
      }
      const itemsQty = Array.isArray(t.items)
        ? t.items.reduce((acc, it) => acc + Number(it.qty || 1), 0)
        : 1;

      map[bName].trxCount += 1;
      map[bName].itemCount += itemsQty;
      map[bName].revenue += Number(t.total || 0);
    });

    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [filteredTransactions, barbers]);

  // Rekap Layanan Terlaris
  const serviceRecap = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};

    filteredTransactions.forEach((t) => {
      if (!Array.isArray(t.items)) return;
      t.items.forEach((it) => {
        const key = it.name || 'Layanan';
        if (!map[key]) map[key] = { name: key, qty: 0, revenue: 0 };
        const q = Number(it.qty || 1);
        map[key].qty += q;
        map[key].revenue += Number(it.price || 0) * q;
      });
    });

    return Object.values(map).sort((a, b) => b.qty - a.qty);
  }, [filteredTransactions]);

  // Simpan Rekap Harian ke Supabase (daily_recaps)
  const handleSaveClosing = async () => {
    setSavingClosing(true);
    const breakdown = barberRecap.map((b) => ({
      name: b.name,
      customers: b.trxCount,
      revenue: b.revenue,
      commission_rate: commissionRate,
      commission_amount: Math.round((b.revenue * commissionRate) / 100),
    }));

    const { error } = await supabase.from('daily_recaps').upsert(
      {
        recap_date: todayStr,
        total_transactions: financeSummary.count,
        total_gross: financeSummary.totalGross,
        total_cash: financeSummary.cashTotal,
        total_qris: financeSummary.qrisTotal,
        total_transfer: financeSummary.transferTotal,
        total_discount: financeSummary.totalDiscount,
        barber_breakdown: breakdown,
        notes: `Bagi hasil kapster ${commissionRate}%`,
      },
      { onConflict: 'recap_date' }
    );

    setSavingClosing(false);
    if (error) {
      alert(
        'Gagal menyimpan closing (pastikan tabel daily_recaps sudah dibuat di Supabase): ' +
          error.message
      );
      return;
    }
    if (notify) {
      notify(`Rekap Closing tanggal ${todayStr} berhasil disimpan ke database!`);
    } else {
      alert(`Rekap Closing tanggal ${todayStr} berhasil disimpan!`);
    }
  };

  // ==========================================
  // 1. EXPORT EXCEL RAPI (.XLS)
  // ==========================================
  const handleExportExcel = () => {
    const barberRows = barberRecap
      .map((b) => {
        const share = Math.round((b.revenue * commissionRate) / 100);
        const shop = b.revenue - share;
        return `
          <tr>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;font-weight:bold;">${b.name}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">${b.trxCount} org (${b.itemCount} layanan)</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;">${b.revenue}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;color:#047857;font-weight:bold;">${share}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;">${shop}</td>
          </tr>
        `;
      })
      .join('');

    const trxRows = filteredTransactions
      .map((t, i) => {
        const dateStr = t.created_at ? new Date(t.created_at).toLocaleString('id-ID') : '-';
        const itemsStr = Array.isArray(t.items)
          ? t.items.map((it) => `${it.name} (x${it.qty})`).join(', ')
          : '-';
        return `
          <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${i + 1}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;">${t.id}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;">${dateStr}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;font-weight:bold;">${t.customer_name}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;">${t.barber_name}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;">${itemsStr}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${t.payment_method}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;">${t.discount || 0}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-weight:bold;">${t.total || 0}</td>
          </tr>
        `;
      })
      .join('');

    const htmlExcel = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8" /></head>
      <body style="font-family:Arial,sans-serif;font-size:12px;">
        <h2 style="margin:0;color:#18181b;">LAPORAN REKAP PENDAPATAN - AZKA BARBERSHOP</h2>
        <p style="margin:4px 0 16px 0;color:#52525b;">Periode: <b>${periodLabel}</b> | Dicetak pada: ${new Date().toLocaleString('id-ID')}</p>

        <h3 style="margin:12px 0 6px 0;color:#1e3a8a;">A. RINGKASAN KEUANGAN</h3>
        <table style="border-collapse:collapse;width:480px;margin-bottom:18px;">
          <tr style="background:#18181b;color:#fbbf24;">
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Keterangan</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Jumlah (Rp)</th>
          </tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 10px;">Total Transaksi</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;font-weight:bold;">${financeSummary.count} Transaksi</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 10px;">Tunai (Cash)</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;">${financeSummary.cashTotal}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 10px;">Non-Tunai (QRIS)</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;">${financeSummary.qrisTotal}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 10px;">Transfer Bank</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;">${financeSummary.transferTotal}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:6px 10px;">Total Diskon Diberikan</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;">${financeSummary.totalDiscount}</td></tr>
          <tr style="background:#fef3c7;font-weight:bold;"><td style="border:1px solid #cbd5e1;padding:8px 10px;">TOTAL OMZET KOTOR</td><td style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${financeSummary.totalGross}</td></tr>
          <tr style="background:#d1fae5;font-weight:bold;"><td style="border:1px solid #cbd5e1;padding:8px 10px;">Total Komisi Kapster (${commissionRate}%)</td><td style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${financeSummary.totalBarberShare}</td></tr>
          <tr style="background:#e0e7ff;font-weight:bold;"><td style="border:1px solid #cbd5e1;padding:8px 10px;">Pendapatan Bersih Toko (${100 - commissionRate}%)</td><td style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;">${financeSummary.totalShopNet}</td></tr>
        </table>

        <h3 style="margin:12px 0 6px 0;color:#1e3a8a;">B. REKAP KINERJA & KOMISI KAPSTER (${commissionRate}%)</h3>
        <table style="border-collapse:collapse;width:720px;margin-bottom:18px;">
          <tr style="background:#18181b;color:#ffffff;">
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Nama Kapster</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:center;">Jumlah Pelanggan</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Total Omzet Jasa</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Hak Kapster (${commissionRate}%)</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Bagian Toko (${100 - commissionRate}%)</th>
          </tr>
          ${barberRows}
        </table>

        <h3 style="margin:12px 0 6px 0;color:#1e3a8a;">C. RINCIAN TRANSAKSI</h3>
        <table style="border-collapse:collapse;width:100%;">
          <tr style="background:#18181b;color:#ffffff;">
            <th style="border:1px solid #cbd5e1;padding:8px;">No</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">No. Invoice</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Waktu</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Pelanggan</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Kapster</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">Layanan</th>
            <th style="border:1px solid #cbd5e1;padding:8px;">Metode</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Diskon</th>
            <th style="border:1px solid #cbd5e1;padding:8px;text-align:right;">Total</th>
          </tr>
          ${trxRows}
          <tr style="background:#fef3c7;font-weight:bold;">
            <td colspan="7" style="border:1px solid #cbd5e1;padding:8px;text-align:right;">GRAND TOTAL</td>
            <td style="border:1px solid #cbd5e1;padding:8px;text-align:right;">${financeSummary.totalDiscount}</td>
            <td style="border:1px solid #cbd5e1;padding:8px;text-align:right;">${financeSummary.totalGross}</td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlExcel], {
      type: 'application/vnd.ms-excel;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan-AZKA-${period}-${todayStr}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // ==========================================
  // 2. EXPORT PDF ELEGAN (A4 PRINT VIEW - SOLID)
  // ==========================================
  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank', 'width=960,height=800');
    if (!printWindow) {
      alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak atau menyimpan PDF.');
      return;
    }

    const barberRows = barberRecap
      .map((b) => {
        const share = Math.round((b.revenue * commissionRate) / 100);
        const shop = b.revenue - share;
        return `
          <tr>
            <td><strong>${b.name}</strong></td>
            <td class="center">${b.trxCount} org (${b.itemCount} item)</td>
            <td class="right">${formatRupiah(b.revenue)}</td>
            <td class="right green"><strong>${formatRupiah(share)}</strong></td>
            <td class="right">${formatRupiah(shop)}</td>
          </tr>
        `;
      })
      .join('');

    const trxRows = filteredTransactions
      .map((t, i) => {
        const dateStr = t.created_at
          ? new Date(t.created_at).toLocaleString('id-ID', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '-';
        const itemsStr = Array.isArray(t.items)
          ? t.items.map((it) => `${it.name} (x${it.qty})`).join(', ')
          : '-';
        return `
          <tr>
            <td class="center">${i + 1}</td>
            <td class="mono">${t.id}</td>
            <td>${dateStr}</td>
            <td><strong>${t.customer_name}</strong></td>
            <td>${t.barber_name}</td>
            <td>${itemsStr}</td>
            <td class="center"><span class="badge">${t.payment_method}</span></td>
            <td class="right"><strong>${formatRupiah(t.total)}</strong></td>
          </tr>
        `;
      })
      .join('');

    const htmlPDF = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Laporan Rekap AZKA Barbershop - ${periodLabel}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
            color: #18181b;
            margin: 0;
            padding: 0;
            font-size: 11px;
            line-height: 1.45;
          }
          .header {
            background: #18181b;
            color: #ffffff;
            padding: 20px 24px;
            border-radius: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 18px;
          }
          .header h1 {
            margin: 0;
            font-size: 20px;
            letter-spacing: 0.06em;
            color: #fbbf24;
          }
          .header p { margin: 3px 0 0 0; font-size: 11px; color: #e4e4e7; }
          .meta-box {
            text-align: right;
            background: #27272a;
            padding: 8px 12px;
            border-radius: 8px;
            border: 1px solid #d97706;
          }
          .meta-box div { font-size: 10px; color: #fde68a; }
          .meta-box strong { font-size: 12px; color: #ffffff; }

          .cards {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 18px;
          }
          .card {
            border: 1px solid #e4e4e7;
            border-radius: 10px;
            padding: 10px 12px;
            background: #fafafa;
          }
          .card.highlight {
            background: #fffbeb;
            border-color: #f59e0b;
          }
          .card span { display: block; font-size: 9px; text-transform: uppercase; font-weight: 700; color: #71717a; }
          .card strong { display: block; font-size: 14px; margin-top: 3px; color: #18181b; font-family: monospace; }
          .card small { display: block; font-size: 9px; color: #059669; margin-top: 2px; font-weight: 600; }

          h3 {
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #18181b;
            border-left: 4px solid #d97706;
            padding-left: 8px;
            margin: 18px 0 8px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 14px;
          }
          th {
            background: #f4f4f5;
            color: #3f3f46;
            font-weight: 700;
            text-align: left;
            padding: 7px 8px;
            border-bottom: 2px solid #d4d4d8;
            font-size: 10px;
            text-transform: uppercase;
          }
          td {
            padding: 6px 8px;
            border-bottom: 1px solid #e4e4e7;
            font-size: 10.5px;
          }
          tr:nth-child(even) td { background: #fcfcfd; }
          .right { text-align: right; }
          .center { text-align: center; }
          .mono { font-family: monospace; font-size: 10px; }
          .green { color: #047857; }
          .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 4px;
            background: #f4f4f5;
            border: 1px solid #d4d4d8;
            font-size: 9px;
            font-weight: 700;
          }
          .total-row td {
            background: #fef3c7 !important;
            border-top: 2px solid #d97706;
            border-bottom: 2px solid #d97706;
            font-weight: 800;
            font-size: 11px;
          }
          .footer-sign {
            margin-top: 28px;
            display: flex;
            justify-content: space-between;
            page-break-inside: avoid;
          }
          .sign-box {
            width: 200px;
            text-align: center;
          }
          .sign-line {
            margin-top: 52px;
            border-top: 1px solid #71717a;
            padding-top: 4px;
            font-weight: 700;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>AZKA BARBERSHOP</h1>
            <p>Jl. Raya Merdeka No. 88 • Laporan Rekap Keuangan &amp; Kinerja Kapster</p>
          </div>
          <div class="meta-box">
            <div>PERIODE LAPORAN</div>
            <strong>${periodLabel}</strong>
            <div style="margin-top:2px;">Dicetak: ${new Date().toLocaleString('id-ID')}</div>
          </div>
        </div>

        <div class="cards">
          <div class="card highlight">
            <span>Total Omzet Kotor</span>
            <strong>${formatRupiah(financeSummary.totalGross)}</strong>
            <small>${financeSummary.count} Transaksi Selesai</small>
          </div>
          <div class="card">
            <span>Tunai (Cash)</span>
            <strong>${formatRupiah(financeSummary.cashTotal)}</strong>
            <small>Uang fisik laci kasir</small>
          </div>
          <div class="card">
            <span>QRIS &amp; Transfer</span>
            <strong>${formatRupiah(financeSummary.qrisTotal + financeSummary.transferTotal)}</strong>
            <small>QRIS: ${formatRupiah(financeSummary.qrisTotal)}</small>
          </div>
          <div class="card">
            <span>Bersih Toko (${100 - commissionRate}%)</span>
            <strong>${formatRupiah(financeSummary.totalShopNet)}</strong>
            <small>Komisi Kapster: ${formatRupiah(financeSummary.totalBarberShare)}</small>
          </div>
        </div>

        <h3>Rekap Kinerja &amp; Bagi Hasil Kapster (${commissionRate}%)</h3>
        <table>
          <thead>
            <tr>
              <th>Nama Kapster</th>
              <th class="center">Jumlah Layanan</th>
              <th class="right">Omzet Jasa</th>
              <th class="right">Hak Kapster (${commissionRate}%)</th>
              <th class="right">Bagian Toko (${100 - commissionRate}%)</th>
            </tr>
          </thead>
          <tbody>
            ${barberRows}
            <tr class="total-row">
              <td>TOTAL KESELURUHAN</td>
              <td class="center">${financeSummary.count} Transaksi</td>
              <td class="right">${formatRupiah(financeSummary.totalGross)}</td>
              <td class="right green">${formatRupiah(financeSummary.totalBarberShare)}</td>
              <td class="right">${formatRupiah(financeSummary.totalShopNet)}</td>
            </tr>
          </tbody>
        </table>

        <h3>Rincian Transaksi Periode Terpilih</h3>
        <table>
          <thead>
            <tr>
              <th class="center" style="width:32px;">No</th>
              <th>No. Invoice</th>
              <th>Waktu</th>
              <th>Pelanggan</th>
              <th>Kapster</th>
              <th>Layanan</th>
              <th class="center">Metode</th>
              <th class="right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${trxRows || '<tr><td colspan="8" class="center">Tidak ada transaksi pada periode ini.</td></tr>'}
            <tr class="total-row">
              <td colspan="7" class="right">TOTAL PENDAPATAN</td>
              <td class="right">${formatRupiah(financeSummary.totalGross)}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer-sign">
          <div class="sign-box">
            <div>Dibuat Oleh (Kasir / Admin),</div>
            <div class="sign-line">( .............................. )</div>
          </div>
          <div class="sign-box">
            <div>Disetujui Oleh (Owner),</div>
            <div class="sign-line">( Bang Azka )</div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlPDF);
    printWindow.document.close();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* HEADER & FILTER PERIODE */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 leading-tight">
                Rekap Pendapatan &amp; Kinerja Kapster
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-500 mt-0.5">
                Laporan tutup kasir, metode pembayaran, dan pembagian komisi kapster
              </p>
            </div>
          </div>

          {/* TOMBOL EXPORT PDF, EXCEL & CLOSING */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPDF}
              disabled={filteredTransactions.length === 0}
              className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredTransactions.length === 0}
              className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel</span>
            </button>

            {period === 'today' && (
              <button
                type="button"
                onClick={handleSaveClosing}
                disabled={savingClosing}
                className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-amber-600 text-amber-400 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{savingClosing ? 'Menyimpan...' : 'Simpan Closing'}</span>
              </button>
            )}
          </div>
        </div>

        {/* FILTER PERIODE RAPI SEJAJAR */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
          <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5">
            {PERIOD_TABS.map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setPeriod(tabItem.id)}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold border text-center transition-colors ${
                  period === tabItem.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-[#F8F7F4] text-zinc-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          {period === 'custom' && (
            <div className="flex items-center justify-between sm:justify-start gap-2 bg-[#F8F7F4] border border-stone-300 px-3 py-2 rounded-xl">
              <Calendar className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-xs font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none"
              />
              <span className="text-xs font-bold text-zinc-400">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-xs font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* 4 KARTU METRIK KEUANGAN SOLID DENGAN WATERMARK ICON */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. TOTAL PENDAPATAN (INDIGO SOLID) */}
        <div className="relative overflow-hidden rounded-2xl bg-indigo-600 text-white p-4 sm:p-5 shadow-xs">
          <DollarSign className="w-20 h-20 text-white/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-100">
                Total Omzet
              </span>
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-white" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] text-base sm:text-xl font-extrabold tracking-tight pt-1">
              {formatRupiah(financeSummary.totalGross)}
            </p>
            <p className="text-[11px] text-indigo-100 font-semibold">
              {financeSummary.count} transaksi lunas
            </p>
          </div>
        </div>

        {/* 2. TUNAI / CASH (EMERALD SOLID) */}
        <div className="relative overflow-hidden rounded-2xl bg-emerald-600 text-white p-4 sm:p-5 shadow-xs">
          <Banknote className="w-20 h-20 text-white/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                Tunai (Cash)
              </span>
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <Banknote className="w-4 h-4 text-white" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] text-base sm:text-xl font-extrabold tracking-tight pt-1">
              {formatRupiah(financeSummary.cashTotal)}
            </p>
            <p className="text-[11px] text-emerald-100 font-semibold">
              Uang fisik laci kasir
            </p>
          </div>
        </div>

        {/* 3. QRIS (SKY BLUE SOLID) */}
        <div className="relative overflow-hidden rounded-2xl bg-sky-600 text-white p-4 sm:p-5 shadow-xs">
          <QrCode className="w-20 h-20 text-white/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
                Non-Tunai QRIS
              </span>
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <QrCode className="w-4 h-4 text-white" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] text-base sm:text-xl font-extrabold tracking-tight pt-1">
              {formatRupiah(financeSummary.qrisTotal)}
            </p>
            <p className="text-[11px] text-sky-100 font-semibold">
              Masuk rekening QRIS
            </p>
          </div>
        </div>

        {/* 4. TRANSFER & BERSIH TOKO (OBSIDIAN CHARCOAL SOLID) */}
        <div className="relative overflow-hidden rounded-2xl bg-zinc-900 text-white p-4 sm:p-5 shadow-xs">
          <Building2 className="w-20 h-20 text-amber-400/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Transfer Bank
              </span>
              <span className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-amber-400" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] text-base sm:text-xl font-extrabold text-amber-400 tracking-tight pt-1">
              {formatRupiah(financeSummary.transferTotal)}
            </p>
            <p className="text-[11px] text-zinc-300 font-semibold truncate">
              Bersih Toko: {formatRupiah(financeSummary.totalShopNet)}
            </p>
          </div>
        </div>
      </div>

      {/* REKAP PER KAPSTER & LAYANAN TERLARIS */}
      <div className="grid lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-zinc-900">
                  Rekap &amp; Komisi Kapster
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Perhitungan otomatis bagi hasil layanan
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2 text-xs bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
              <span className="font-bold text-indigo-900">Komisi Kapster:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(Number(e.target.value))}
                  className="w-12 bg-white border border-indigo-300 rounded-lg px-1.5 py-0.5 text-center font-[family-name:var(--font-mono)] font-extrabold text-indigo-900 focus:outline-none"
                />
                <span className="font-extrabold text-indigo-900">%</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-zinc-500">
                  <th className="py-2.5 font-bold">Nama Kapster</th>
                  <th className="py-2.5 font-bold text-center">Pelanggan</th>
                  <th className="py-2.5 font-bold text-right">Omzet Jasa</th>
                  <th className="py-2.5 font-bold text-right text-emerald-700">
                    Hak ({commissionRate}%)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {barberRecap.map((b) => {
                  const barberShare = Math.round((b.revenue * commissionRate) / 100);
                  return (
                    <tr key={b.name} className="hover:bg-[#F8F7F4]">
                      <td className="py-3 font-extrabold text-zinc-900">{b.name}</td>
                      <td className="py-3 text-center font-[family-name:var(--font-mono)] text-zinc-600">
                        {b.trxCount} org ({b.itemCount})
                      </td>
                      <td className="py-3 text-right font-[family-name:var(--font-mono)] font-bold text-zinc-800">
                        {formatRupiah(b.revenue)}
                      </td>
                      <td className="py-3 text-right font-[family-name:var(--font-mono)] font-extrabold text-emerald-700">
                        {formatRupiah(barberShare)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* REKAP LAYANAN TERLARIS */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-zinc-900">
                Layanan Terlaris
              </h3>
              <p className="text-[11px] text-zinc-500">
                Menu paling sering dipilih pelanggan
              </p>
            </div>
          </div>

          {serviceRecap.length === 0 ? (
            <p className="text-xs font-semibold text-zinc-400 py-8 text-center border border-dashed border-stone-200 rounded-xl bg-[#F8F7F4]">
              Belum ada data layanan pada periode ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {serviceRecap.map((s, idx) => (
                <div
                  key={s.name}
                  className="p-3 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-zinc-900 text-amber-400 font-[family-name:var(--font-mono)] text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-extrabold text-xs text-zinc-900 truncate">{s.name}</p>
                      <p className="text-[11px] text-zinc-500">{s.qty}x dipesan</p>
                    </div>
                  </div>
                  <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold text-emerald-700 shrink-0">
                    {formatRupiah(s.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RINCIAN TRANSAKSI PERIODE TERPILIH */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-zinc-900">
                Daftar Transaksi Periode Terpilih
              </h3>
              <p className="text-[11px] text-zinc-500">
                Rincian seluruh invoice pada periode {periodLabel}
              </p>
            </div>
          </div>

          <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold px-2.5 py-1 rounded-lg bg-zinc-900 text-amber-400">
            {filteredTransactions.length} Trx
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="text-xs font-semibold text-zinc-400 py-8 text-center border border-dashed border-stone-200 rounded-xl bg-[#F8F7F4]">
            Tidak ada transaksi pada rentang waktu yang dipilih.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-zinc-500">
                  <th className="py-2.5 font-bold">Invoice</th>
                  <th className="py-2.5 font-bold">Pelanggan</th>
                  <th className="py-2.5 font-bold">Kapster</th>
                  <th className="py-2.5 font-bold">Metode</th>
                  <th className="py-2.5 font-bold text-right">Total</th>
                  <th className="py-2.5 font-bold text-right">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8F7F4]">
                    <td className="py-2.5 font-[family-name:var(--font-mono)] font-bold text-amber-800 whitespace-nowrap pr-3">
                      {t.id}
                    </td>
                    <td className="py-2.5 font-extrabold text-zinc-900 whitespace-nowrap pr-3">
                      {t.customer_name}
                    </td>
                    <td className="py-2.5 text-zinc-600 whitespace-nowrap pr-3">
                      {t.barber_name}
                    </td>
                    <td className="py-2.5 whitespace-nowrap pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${
                          t.payment_method === 'Cash'
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.payment_method === 'QRIS'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {t.payment_method}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-[family-name:var(--font-mono)] font-extrabold text-emerald-700 whitespace-nowrap">
                      {formatRupiah(t.total)}
                    </td>
                    <td className="py-2.5 text-right pl-2">
                      <button
                        type="button"
                        onClick={() => setTrxPrint(t)}
                        className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-zinc-900 hover:text-white text-zinc-700 transition-colors"
                        title="Cetak Ulang Struk"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}