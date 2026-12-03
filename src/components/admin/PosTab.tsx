'use client';

import React, { useState, useMemo } from 'react';
import { supabase, formatRupiah, formatQueueNumber } from '@/lib/supabase';
import {
  Receipt,
  ShoppingBag,
  Minus,
  Plus,
  Printer,
  History,
  CreditCard,
  Scissors,
  Clock,
  User,
  UserCheck,
  Tag,
  Banknote,
  QrCode,
  Building2,
  Ticket,
  Trash2,
  CheckCircle2,
  CalendarPlus,
} from 'lucide-react';

interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  active?: boolean;
}

interface Barber {
  id: string;
  name: string;
  code?: string;
}

interface Booking {
  id: string;
  queue_number: number;
  customer_name: string;
  whatsapp?: string;
  service_id: string;
  barber_id: string;
  booking_date: string;
  booking_time: string;
  notes?: string;
  status: string;
  created_at?: string;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

interface Transaction {
  id: string;
  booking_id?: string | null;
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

interface PosTabProps {
  todayStr: string;
  services: Service[];
  barbers: Barber[];
  bookings: Booking[];
  transactions: Transaction[];
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  customerName: string;
  setCustomerName: (v: string) => void;
  linkedBookingId: string | null;
  setLinkedBookingId: (v: string | null) => void;
  barberId: string;
  setBarberId: (v: string) => void;
  discount: number;
  setDiscount: (v: number) => void;
  cashReceived: string;
  setCashReceived: (v: string) => void;
  sendToPOS: (b: Booking) => void;
  setTrxPrint: (trx: Transaction) => void;
  notify: (msg: string) => void;
  fetchAll: () => void;
}

const CATEGORY_STYLES: { label: string; activeBg: string }[] = [
  { label: 'Semua', activeBg: 'bg-zinc-900 text-white border-zinc-900' },
  { label: 'Haircut', activeBg: 'bg-amber-600 text-white border-amber-600' },
  { label: 'Coloring', activeBg: 'bg-violet-600 text-white border-violet-600' },
  { label: 'Treatment', activeBg: 'bg-emerald-600 text-white border-emerald-600' },
];

const PAYMENT_METHODS: {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeBg: string;
  iconColor: string;
}[] = [
  {
    id: 'Cash',
    label: 'Tunai',
    icon: Banknote,
    activeBg: 'bg-emerald-600 text-white border-emerald-600',
    iconColor: 'text-emerald-600',
  },
  {
    id: 'QRIS',
    label: 'QRIS',
    icon: QrCode,
    activeBg: 'bg-sky-600 text-white border-sky-600',
    iconColor: 'text-sky-600',
  },
  {
    id: 'Transfer',
    label: 'Transfer',
    icon: Building2,
    activeBg: 'bg-indigo-600 text-white border-indigo-600',
    iconColor: 'text-indigo-600',
  },
];

export default function PosTab({
  todayStr,
  services,
  barbers,
  bookings,
  transactions,
  cart,
  setCart,
  customerName,
  setCustomerName,
  linkedBookingId,
  setLinkedBookingId,
  barberId,
  setBarberId,
  discount,
  setDiscount,
  cashReceived,
  setCashReceived,
  sendToPOS,
  setTrxPrint,
  notify,
  fetchAll,
}: PosTabProps) {
  const [posCategory, setPosCategory] = useState('Semua');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [savingTrx, setSavingTrx] = useState(false);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status === 'Menunggu' || b.status === 'Dikonfirmasi'),
    [bookings]
  );

  const addToCart = (srv: Service) => {
    setCart((prev) => {
      const exist = prev.find((i) => i.id === srv.id);
      if (exist) {
        return prev.map((i) => (i.id === srv.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { id: srv.id, name: srv.name, price: srv.price, qty: 1 }];
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.price * i.qty, 0),
    [cart]
  );
  const grandTotal = Math.max(0, subtotal - (Number(discount) || 0));
  const changeAmount = Math.max(0, (Number(cashReceived) || 0) - grandTotal);

  const completeTransaction = async () => {
    if (cart.length === 0) return notify('Keranjang kasir masih kosong!');
    if (paymentMethod === 'Cash' && Number(cashReceived) < grandTotal) {
      return notify('Nominal uang tunai kurang dari total tagihan!');
    }

    setSavingTrx(true);
    const brb = barbers.find((b) => b.id === barberId);
    const invId = `INV-${(todayStr || '20261203').replace(/-/g, '')}-${Math.floor(
      100 + Math.random() * 899
    )}`;

    const payload = {
      id: invId,
      booking_id: linkedBookingId,
      customer_name: customerName.trim() || 'Pelanggan Walk-in',
      barber_name: brb?.name || 'Admin Azka',
      items: cart,
      discount: Number(discount) || 0,
      total: grandTotal,
      payment_method: paymentMethod,
      cash_received: paymentMethod === 'Cash' ? Number(cashReceived) : grandTotal,
      change_amount: paymentMethod === 'Cash' ? changeAmount : 0,
    };

    const { data, error } = await supabase
      .from('transactions')
      .insert(payload)
      .select()
      .single();

    if (error) {
      setSavingTrx(false);
      return notify('Gagal menyimpan transaksi: ' + error.message);
    }

    if (linkedBookingId) {
      await supabase.from('bookings').update({ status: 'Selesai' }).eq('id', linkedBookingId);
    }

    setSavingTrx(false);
    setTrxPrint(data as Transaction);
    setCart([]);
    setCustomerName('');
    setLinkedBookingId(null);
    setDiscount(0);
    setCashReceived('');
    notify('Transaksi berhasil disimpan dan selesai!');
    fetchAll();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid lg:grid-cols-12 gap-5 sm:gap-6">
        {/* KOLOM KIRI: KATALOG MENU LAYANAN */}
        <div className="lg:col-span-7 space-y-4">
          {/* Header Kasir & Tarik Booking */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 leading-tight">
                  Kasir &amp; Point of Sale
                </h2>
                <p className="text-[11px] sm:text-xs text-zinc-500 mt-0.5">
                  Pilih layanan atau tarik dari antrean booking
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-auto">
              <CalendarPlus className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value=""
                onChange={(e) => {
                  const found = bookings.find((b) => b.id === e.target.value);
                  if (found) sendToPOS(found);
                }}
                className="w-full sm:w-56 bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-extrabold rounded-xl pl-8 pr-3 py-2.5 focus:outline-none focus:border-emerald-600"
              >
                <option value="" disabled>
                  Tarik Booking Aktif ({activeBookings.length})...
                </option>
                {activeBookings.map((b) => {
                  const brb = barbers.find((x) => x.id === b.barber_id);
                  return (
                    <option key={b.id} value={b.id}>
                      {formatQueueNumber(b.queue_number, brb?.code)} - {b.customer_name} ({b.booking_time})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Filter Kategori & Grid Layanan */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5">
              {CATEGORY_STYLES.map((cat) => {
                const isActive = posCategory === cat.label;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => setPosCategory(cat.label)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-extrabold border transition-colors text-center ${
                      isActive
                        ? cat.activeBg
                        : 'bg-[#F8F7F4] text-zinc-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {services
                .filter(
                  (s) =>
                    s.active !== false &&
                    (posCategory === 'Semua' || s.category === posCategory)
                )
                .map((srv) => {
                  const inCart = cart.find((c) => c.id === srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => addToCart(srv)}
                      className={`p-3.5 rounded-xl border text-left flex justify-between items-center gap-2 transition-all ${
                        inCart
                          ? 'bg-emerald-50/70 border-emerald-500 shadow-xs'
                          : 'bg-[#F8F7F4] border-stone-200 hover:border-emerald-500 hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs sm:text-sm font-extrabold text-zinc-900 truncate">
                            {srv.name}
                          </p>
                          {inCart && (
                            <span className="font-[family-name:var(--font-mono)] text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-600 text-white shrink-0">
                              {inCart.qty}x
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Scissors className="w-3 h-3 text-amber-600" />
                            <span>{srv.category}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-sky-600" />
                            <span>{srv.duration} mnt</span>
                          </span>
                        </div>
                      </div>

                      <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold text-emerald-700 bg-white border border-stone-200 px-2.5 py-1.5 rounded-lg shrink-0">
                        {formatRupiah(srv.price)}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* KOLOM KANAN: BILL & PEMBAYARAN KASIR */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4 h-fit shadow-xs">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-zinc-900 leading-none">
                  Struk Pembayaran
                </h3>
                <p className="text-[11px] text-zinc-500 mt-1">Ringkasan tagihan pelanggan</p>
              </div>
            </div>

            {linkedBookingId ? (
              <span className="font-[family-name:var(--font-mono)] text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                <Ticket className="w-3 h-3 text-amber-700" />
                <span>{linkedBookingId}</span>
              </span>
            ) : (
              cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-[11px] font-bold text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Kosongkan</span>
                </button>
              )
            )}
          </div>

          {/* Input Nama & Kapster */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="relative">
              <User className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Nama Pelanggan (Walk-in)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl pl-8 pr-3 py-2.5 text-xs font-semibold text-zinc-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
              />
            </div>

            <div className="relative">
              <UserCheck className="w-3.5 h-3.5 text-amber-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={barberId}
                onChange={(e) => setBarberId(e.target.value)}
                className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl pl-8 pr-2.5 py-2.5 text-xs font-bold text-zinc-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
              >
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Daftar Item Keranjang */}
          <div className="space-y-2 border-y border-stone-200 py-3 min-h-[120px]">
            {cart.length === 0 ? (
              <div className="h-24 flex flex-col items-center justify-center text-zinc-400 text-xs">
                <ShoppingBag className="w-6 h-6 mb-1.5 opacity-50" />
                <span>Ketuk menu layanan untuk menambahkan</span>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center gap-2 text-xs bg-[#F8F7F4] border border-stone-200 p-2.5 rounded-xl"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-zinc-900 truncate">{item.name}</p>
                    <p className="font-[family-name:var(--font-mono)] font-bold text-emerald-700 mt-0.5">
                      {formatRupiah(item.price * item.qty)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, -1)}
                      className="w-7 h-7 bg-white hover:bg-rose-50 text-zinc-700 hover:text-rose-700 border border-stone-300 rounded-lg flex items-center justify-center transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-[family-name:var(--font-mono)] font-extrabold w-5 text-center text-zinc-900">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, 1)}
                      className="w-7 h-7 bg-white hover:bg-emerald-50 text-zinc-700 hover:text-emerald-700 border border-stone-300 rounded-lg flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Diskon & Total */}
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-zinc-600 font-bold inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-rose-600" />
                <span>Diskon (Rp)</span>
              </span>
              <input
                type="number"
                min={0}
                value={discount || ''}
                placeholder="0"
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-32 bg-[#F8F7F4] border border-stone-300 rounded-xl px-3 py-1.5 text-right font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>

            <div className="flex justify-between items-center bg-zinc-900 text-white px-3.5 py-3 rounded-xl">
              <span className="font-extrabold text-xs uppercase tracking-wider text-zinc-300">
                Total Tagihan
              </span>
              <span className="font-[family-name:var(--font-mono)] font-extrabold text-base sm:text-lg text-amber-400">
                {formatRupiah(grandTotal)}
              </span>
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((m) => {
              const Icon = m.icon;
              const isActive = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 transition-colors ${
                    isActive
                      ? m.activeBg
                      : 'bg-[#F8F7F4] text-zinc-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : m.iconColor}`} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Kalkulator Kembalian Tunai */}
          {paymentMethod === 'Cash' && (
            <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl space-y-2.5 text-xs">
              <div className="flex justify-between items-center gap-2">
                <span className="font-bold text-emerald-950">Tunai Diterima:</span>
                <input
                  type="number"
                  placeholder="0"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="w-32 bg-white border border-emerald-300 rounded-xl px-3 py-1.5 text-right font-[family-name:var(--font-mono)] font-extrabold text-zinc-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              {/* Tombol Cepat Nominal */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashReceived(String(grandTotal))}
                  className="py-1.5 rounded-lg bg-white hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 font-[family-name:var(--font-mono)] text-[11px] font-extrabold transition-colors"
                >
                  Uang Pas
                </button>
                <button
                  type="button"
                  onClick={() => setCashReceived('50000')}
                  className="py-1.5 rounded-lg bg-white hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 font-[family-name:var(--font-mono)] text-[11px] font-extrabold transition-colors"
                >
                  Rp 50.000
                </button>
                <button
                  type="button"
                  onClick={() => setCashReceived('100000')}
                  className="py-1.5 rounded-lg bg-white hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 font-[family-name:var(--font-mono)] text-[11px] font-extrabold transition-colors"
                >
                  Rp 100.000
                </button>
              </div>

              <div className="flex justify-between items-center pt-1 border-t border-emerald-200/80 font-extrabold text-emerald-900">
                <span>Kembalian:</span>
                <span className="font-[family-name:var(--font-mono)] text-sm">
                  {formatRupiah(changeAmount)}
                </span>
              </div>
            </div>
          )}

          {/* Tombol Selesaikan Transaksi (Solid Emerald) */}
          <button
            type="button"
            disabled={savingTrx}
            onClick={completeTransaction}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {savingTrx ? 'Memproses...' : 'Selesaikan & Cetak Struk'}
            </span>
          </button>
        </div>
      </div>

      {/* RIWAYAT TRANSAKSI */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <History className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-zinc-900">
                Riwayat Transaksi Kasir
              </h3>
              <p className="text-[11px] text-zinc-500">
                Cetak ulang struk pembayaran pelanggan
              </p>
            </div>
          </div>

          <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold px-2.5 py-1 rounded-lg bg-zinc-900 text-amber-400">
            {transactions.length} Struk
          </span>
        </div>

        {transactions.length === 0 ? (
          <p className="text-xs font-semibold text-zinc-400 py-8 text-center border border-dashed border-stone-200 rounded-xl bg-[#F8F7F4]">
            Belum ada transaksi kasir tercatat.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-[family-name:var(--font-mono)] text-[11px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md">
                      {t.id}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                      {t.payment_method}
                    </span>
                  </div>
                  <p className="font-extrabold text-sm text-zinc-900 truncate mt-1.5">
                    {t.customer_name}
                  </p>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-extrabold text-emerald-700 mt-0.5">
                    {formatRupiah(t.total)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setTrxPrint(t)}
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 hover:bg-zinc-900 hover:text-white hover:border-zinc-900 text-zinc-800 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Cetak</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}