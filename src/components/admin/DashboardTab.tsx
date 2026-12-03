'use client';

import React, { useMemo, useState } from 'react';
import { formatRupiah } from '@/lib/supabase';
import {
  Banknote,
  CalendarCheck,
  Scissors,
  Sparkles,
  Printer,
  ArrowUpRight,
  Clock,
  Receipt,
  BarChart3,
  Award,
  TrendingUp,
} from 'lucide-react';

interface Service {
  id: string;
  name: string;
  active?: boolean;
}

interface Booking {
  id: string;
  queue_number: number;
  customer_name: string;
  service_id: string;
  booking_date: string;
  booking_time: string;
  status: string;
}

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
  payment_method: string;
  discount?: number;
  total: number;
  created_at?: string;
}

interface GalleryItem {
  id: string;
}

type AdminTab = 'dashboard' | 'bookings' | 'pos' | 'recap' | 'services' | 'gallery';

interface DashboardTabProps {
  services: Service[];
  bookings: Booking[];
  transactions: Transaction[];
  gallery: GalleryItem[];
  setTab: (tab: AdminTab) => void;
  setTrxPrint: (trx: Transaction) => void;
}

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BARBER_BAR_COLORS = [
  'bg-amber-500',
  'bg-sky-600',
  'bg-emerald-600',
  'bg-violet-600',
  'bg-rose-600',
];

export default function DashboardTab({
  services,
  bookings,
  transactions,
  gallery,
  setTab,
  setTrxPrint,
}: DashboardTabProps) {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);

  const totalRevenue = useMemo(
    () => transactions.reduce((sum, t) => sum + (t.total || 0), 0),
    [transactions]
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status === 'Menunggu' || b.status === 'Dikonfirmasi'),
    [bookings]
  );

  const completedBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'Selesai').length,
    [bookings]
  );

  const activeServicesCount = useMemo(
    () => services.filter((s) => s.active !== false).length,
    [services]
  );

  // ==========================================
  // DATA GRAFIK 1: OMZET 7 HARI TERAKHIR
  // ==========================================
  const last7DaysData = useMemo(() => {
    const baseDate =
      transactions.length > 0 && transactions[0].created_at
        ? new Date(transactions[0].created_at)
        : new Date();

    const days: {
      dateStr: string;
      dayLabel: string;
      shortDate: string;
      total: number;
      count: number;
      isToday: boolean;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - i);
      const offset = d.getTimezoneOffset() * 60000;
      const localIso = new Date(d.getTime() - offset).toISOString().split('T')[0];

      const dayTrx = transactions.filter((t) => {
        if (!t.created_at) return false;
        const td = new Date(t.created_at);
        const tOffset = td.getTimezoneOffset() * 60000;
        const tIso = new Date(td.getTime() - tOffset).toISOString().split('T')[0];
        return tIso === localIso;
      });

      const sum = dayTrx.reduce((acc, item) => acc + (item.total || 0), 0);

      days.push({
        dateStr: localIso,
        dayLabel: DAY_NAMES[d.getDay()],
        shortDate: `${d.getDate()}/${d.getMonth() + 1}`,
        total: sum,
        count: dayTrx.length,
        isToday: i === 0,
      });
    }

    return days;
  }, [transactions]);

  const maxDailyRevenue = useMemo(() => {
    const maxVal = Math.max(...last7DaysData.map((d) => d.total), 0);
    return maxVal > 0 ? maxVal : 1;
  }, [last7DaysData]);

  const weeklyTotal = useMemo(
    () => last7DaysData.reduce((sum, d) => sum + d.total, 0),
    [last7DaysData]
  );

  const activeDay = last7DaysData[selectedDayIdx] || last7DaysData[6];

  // ==========================================
  // DATA GRAFIK 2: PERFORMA OMZET PER KAPSTER
  // ==========================================
  const barberPerformance = useMemo(() => {
    const map: Record<string, { name: string; total: number; count: number }> = {};

    transactions.forEach((t) => {
      const name = t.barber_name || 'Umum';
      if (!map[name]) {
        map[name] = { name, total: 0, count: 0 };
      }
      map[name].total += t.total || 0;
      map[name].count += 1;
    });

    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [transactions]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 4 KARTU KPI SOLID DENGAN WATERMARK ICON */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. TOTAL OMZET (SOLID EMERALD) */}
        <div
          onClick={() => setTab('recap')}
          className="relative overflow-hidden rounded-2xl bg-emerald-600 text-white p-4 sm:p-5 shadow-sm cursor-pointer hover:bg-emerald-700 transition-colors"
        >
          <Banknote className="w-20 h-20 sm:w-24 sm:h-24 text-white/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />

          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-100">
                Total Omzet
              </span>
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <Banknote className="w-4 h-4 text-white" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] font-extrabold text-lg sm:text-2xl tracking-tight leading-none pt-1">
              {formatRupiah(totalRevenue)}
            </p>
            <p className="text-[11px] font-semibold text-emerald-100 pt-1">
              {transactions.length} transaksi lunas
            </p>
          </div>
        </div>

        {/* 2. BOOKING AKTIF (SOLID SKY BLUE) */}
        <div
          onClick={() => setTab('bookings')}
          className="relative overflow-hidden rounded-2xl bg-sky-600 text-white p-4 sm:p-5 shadow-sm cursor-pointer hover:bg-sky-700 transition-colors"
        >
          <CalendarCheck className="w-20 h-20 sm:w-24 sm:h-24 text-white/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />

          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-sky-100">
                Booking Aktif
              </span>
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <CalendarCheck className="w-4 h-4 text-white" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] font-extrabold text-2xl sm:text-3xl tracking-tight leading-none pt-1">
              {activeBookings.length}
            </p>
            <p className="text-[11px] font-semibold text-sky-100 pt-1">
              Menunggu &amp; Dikonfirmasi
            </p>
          </div>
        </div>

        {/* 3. SELESAI CUKUR (SOLID OBSIDIAN CHARCOAL) */}
        <div
          onClick={() => setTab('bookings')}
          className="relative overflow-hidden rounded-2xl bg-zinc-900 text-white p-4 sm:p-5 shadow-sm cursor-pointer hover:bg-zinc-800 transition-colors"
        >
          <Scissors className="w-20 h-20 sm:w-24 sm:h-24 text-amber-400/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />

          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-zinc-300">
                Selesai Cukur
              </span>
              <span className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Scissors className="w-4 h-4 text-amber-400" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] font-extrabold text-2xl sm:text-3xl text-amber-400 tracking-tight leading-none pt-1">
              {completedBookingsCount}
            </p>
            <p className="text-[11px] font-semibold text-zinc-400 pt-1">
              Reservasi selesai
            </p>
          </div>
        </div>

        {/* 4. MENU & GALERI (SOLID AMBER GOLD) */}
        <div
          onClick={() => setTab('services')}
          className="relative overflow-hidden rounded-2xl bg-amber-600 text-white p-4 sm:p-5 shadow-sm cursor-pointer hover:bg-amber-700 transition-colors"
        >
          <Sparkles className="w-20 h-20 sm:w-24 sm:h-24 text-white/15 -rotate-12 absolute -right-3 -bottom-3 pointer-events-none" />

          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-100">
                Menu &amp; Galeri
              </span>
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </span>
            </div>
            <p className="font-[family-name:var(--font-mono)] font-extrabold text-2xl sm:text-3xl tracking-tight leading-none pt-1">
              {activeServicesCount} / {gallery.length}
            </p>
            <p className="text-[11px] font-semibold text-amber-100 pt-1">
              Menu aktif / Foto galeri
            </p>
          </div>
        </div>
      </div>

      {/* ==========================================
          BAGIAN GRAFIK ANALITIK (SOLID LUXURY CHARTS)
      ========================================== */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* GRAFIK 1: TREN PENDAPATAN 7 HARI TERAKHIR (7 KOLOM) */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-zinc-900">
                  Grafik Omzet 7 Hari Terakhir
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Ketuk batang grafik untuk detail harian
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                <TrendingUp className="w-3 h-3" /> 7 Hari
              </span>
              <p className="font-[family-name:var(--font-mono)] font-extrabold text-xs sm:text-sm text-zinc-900 mt-1">
                {formatRupiah(weeklyTotal)}
              </p>
            </div>
          </div>

          {/* Info Hari Terpilih */}
          {activeDay && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs">
              <div>
                <span className="text-zinc-400">Tanggal: </span>
                <span className="font-[family-name:var(--font-mono)] font-bold text-amber-400">
                  {activeDay.dayLabel}, {activeDay.dateStr}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-zinc-300 font-semibold">
                  {activeDay.count} trx
                </span>
                <span className="font-[family-name:var(--font-mono)] font-extrabold text-emerald-400">
                  {formatRupiah(activeDay.total)}
                </span>
              </div>
            </div>
          )}

          {/* Area Batang Grafik */}
          <div className="pt-2">
            <div className="h-44 sm:h-48 grid grid-cols-7 gap-2 sm:gap-3 items-end border-b border-stone-200 pb-2.5 px-1">
              {last7DaysData.map((d, idx) => {
                const pct = d.total > 0 ? Math.max(Math.round((d.total / maxDailyRevenue) * 100), 12) : 6;
                const isSelected = selectedDayIdx === idx;

                let barColor = 'bg-zinc-800 hover:bg-zinc-700';
                if (isSelected) {
                  barColor = 'bg-amber-500';
                } else if (d.isToday) {
                  barColor = 'bg-emerald-600';
                } else if (d.total === 0) {
                  barColor = 'bg-stone-200';
                }

                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className="h-full flex flex-col items-center justify-end gap-1.5 group focus:outline-none cursor-pointer"
                  >
                    <span
                      className={`text-[9px] sm:text-[10px] font-[family-name:var(--font-mono)] font-extrabold transition-colors ${
                        isSelected ? 'text-amber-700' : 'text-zinc-400 group-hover:text-zinc-700'
                      }`}
                    >
                      {d.total > 0 ? `${Math.round(d.total / 1000)}k` : '0'}
                    </span>

                    <div className="w-full max-w-[34px] h-32 sm:h-36 bg-[#F8F7F4] rounded-xl p-1 flex items-end justify-center border border-stone-200/70">
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full rounded-lg transition-all duration-300 ${barColor}`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Label Hari di Bawah Sumbu X */}
            <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-2 px-1 text-center">
              {last7DaysData.map((d, idx) => {
                const isSelected = selectedDayIdx === idx;
                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className="flex flex-col items-center focus:outline-none cursor-pointer"
                  >
                    <span
                      className={`text-[11px] font-extrabold leading-none ${
                        isSelected
                          ? 'text-amber-700'
                          : d.isToday
                          ? 'text-emerald-700'
                          : 'text-zinc-700'
                      }`}
                    >
                      {d.dayLabel}
                    </span>
                    <span className="text-[9px] font-[family-name:var(--font-mono)] text-zinc-400 mt-1">
                      {d.shortDate}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* GRAFIK 2: KONTRIBUSI OMZET KAPSTER (5 KOLOM) */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-zinc-900">
                  Performa Kapster
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Porsi pendapatan per kapster
                </p>
              </div>
            </div>
          </div>

          {barberPerformance.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 border border-dashed border-stone-200 rounded-xl bg-[#F8F7F4]">
              <p className="text-xs font-semibold text-zinc-500">
                Belum ada data transaksi kapster.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 flex-1 flex flex-col justify-center">
              {barberPerformance.slice(0, 5).map((item, idx) => {
                const sharePct =
                  totalRevenue > 0 ? Math.round((item.total / totalRevenue) * 100) : 0;
                const barBg = BARBER_BAR_COLORS[idx % BARBER_BAR_COLORS.length];

                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-zinc-900 text-amber-400 font-[family-name:var(--font-mono)] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-zinc-900 truncate">{item.name}</span>
                        <span className="text-[10px] font-semibold text-zinc-400 shrink-0">
                          ({item.count}x)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-[family-name:var(--font-mono)] font-extrabold text-zinc-900">
                          {formatRupiah(item.total)}
                        </span>
                        <span className="text-[10px] font-[family-name:var(--font-mono)] font-extrabold px-1.5 py-0.5 rounded bg-stone-100 text-zinc-700">
                          {sharePct}%
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-[#F8F7F4] border border-stone-200/80 overflow-hidden">
                      <div
                        style={{ width: `${Math.max(sharePct, 6)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${barBg}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-zinc-500">
            <span>Total Kapster Aktif Transaksi</span>
            <span className="font-[family-name:var(--font-mono)] font-extrabold text-zinc-900">
              {barberPerformance.length} Kapster
            </span>
          </div>
        </div>
      </div>

      {/* DUA KOLOM BAWAH: ANTREAN BOOKING & TRANSAKSI TERBARU */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* ANTREAN BOOKING AKTIF */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-zinc-900">
                  Antrean Booking Terbaru
                </h2>
                <p className="text-[11px] text-zinc-500">Pelanggan yang sedang menunggu</p>
              </div>
            </div>
            <button
              onClick={() => setTab('bookings')}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 flex items-center gap-1 transition-colors"
            >
              <span>Kelola</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeBookings.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-stone-200 rounded-xl bg-[#F8F7F4]">
              <p className="text-xs font-semibold text-zinc-500">
                Belum ada antrean booking aktif saat ini.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeBookings.slice(0, 5).map((b) => {
                const srv = services.find((s) => s.id === b.service_id);
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] border border-stone-200/80"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-xs sm:text-sm text-zinc-900 truncate">
                        {b.customer_name}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {srv?.name || 'Layanan'} • {b.booking_date} ({b.booking_time})
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg shrink-0 ${
                        b.status === 'Dikonfirmasi'
                          ? 'bg-sky-600 text-white'
                          : 'bg-amber-500 text-zinc-950'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* TRANSAKSI KASIR TERBARU */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-extrabold text-sm sm:text-base text-zinc-900">
                  Transaksi Lunas Terbaru
                </h2>
                <p className="text-[11px] text-zinc-500">Riwayat pembayaran di kasir</p>
              </div>
            </div>
            <button
              onClick={() => setTab('recap')}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center gap-1 transition-colors"
            >
              <span>Rekap</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-stone-200 rounded-xl bg-[#F8F7F4]">
              <p className="text-xs font-semibold text-zinc-500">
                Belum ada transaksi tercatat hari ini.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {transactions.slice(0, 5).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] border border-stone-200/80"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-bold text-xs sm:text-sm text-zinc-900 truncate">
                      {t.customer_name}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                      Kapster: {t.barber_name} • {t.payment_method}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-[family-name:var(--font-mono)] font-extrabold text-xs sm:text-sm text-emerald-700">
                      {formatRupiah(t.total)}
                    </span>
                    <button
                      onClick={() => setTrxPrint(t)}
                      className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-zinc-900 hover:text-white text-zinc-700 transition-colors"
                      title="Cetak Struk"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}