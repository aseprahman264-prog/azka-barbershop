/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { supabase, formatQueueNumber, getTodayStr } from '@/lib/supabase';
import {
  Scissors,
  CalendarCheck,
  CreditCard,
  KeyRound,
  ArrowLeft,
  LayoutDashboard,
  CheckCircle2,
  LogOut,
  Image as ImageIcon,
  FileSpreadsheet,
  Crown,
  ExternalLink,
  Power,
  Clock,
  CalendarDays,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';

import DashboardTab from '@/components/admin/DashboardTab';
import BookingsTab from '@/components/admin/BookingsTab';
import PosTab from '@/components/admin/PosTab';
import RecapTab from '@/components/admin/RecapTab';
import ServicesTab from '@/components/admin/ServicesTab';
import GalleryTab from '@/components/admin/GalleryTab';
import PrintModals from '@/components/admin/PrintModals';

interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  description?: string;
  popular?: boolean;
  active?: boolean;
  image_url?: string;
}

interface Barber {
  id: string;
  name: string;
  role: string;
  initials: string;
  specialty?: string;
  experience?: string;
  rating?: number;
  available: boolean;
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
  payment_method: string;
  discount?: number;
  total: number;
  created_at?: string;
}

interface GalleryItem {
  id: string;
  title: string;
  tag: string;
  barber_name?: string;
  barber?: string;
  description?: string;
  desc?: string;
  image_url: string;
}

interface Holiday {
  id: string;
  holiday_date: string;
  barber_id?: string | null;
  reason: string;
}

interface BarberReview {
  id: string;
  barber_id: string;
  rating: number;
}

const DEFAULT_TIME_SLOTS = [
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:30',
  '19:30',
  '20:00',
];

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-mono',
});

type AdminTab = 'dashboard' | 'bookings' | 'pos' | 'recap' | 'services' | 'gallery';

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);

  const [todayStr, setTodayStr] = useState('');
  const [tab, setTab] = useState<AdminTab>('dashboard');

  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [reviews, setReviews] = useState<BarberReview[]>([]);
  const [storeOpen, setStoreOpen] = useState(true);
  const [timeSlots, setTimeSlots] = useState<string[]>(DEFAULT_TIME_SLOTS);
  const [currentAdminPin, setCurrentAdminPin] = useState<string>(
    process.env.NEXT_PUBLIC_ADMIN_PIN || '123456'
  );

  // Shared POS States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [linkedBookingId, setLinkedBookingId] = useState<string | null>(null);
  const [barberId, setBarberId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [cashReceived, setCashReceived] = useState('');

  // Modals & Toast
  const [bookingPrint, setBookingPrint] = useState<Booking | null>(null);
  const [trxPrint, setTrxPrint] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchAll = useCallback(async () => {
    const [
      { data: srv },
      { data: brb },
      { data: bkg },
      { data: trx },
      { data: gal },
      { data: stg },
      { data: hol },
      { data: rev },
    ] = await Promise.all([
      supabase.from('services').select('*').order('price'),
      supabase.from('barbers').select('*').order('created_at'),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
      supabase.from('gallery').select('*').order('created_at', { ascending: false }),
      supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('holidays').select('*').order('holiday_date'),
      supabase.from('barber_reviews').select('id, barber_id, rating'),
    ]);

    if (srv) setServices(srv as Service[]);
    if (brb && brb.length > 0) {
      const typedBarbers = brb as Barber[];
      setBarbers(typedBarbers);
      setBarberId((p) => p || typedBarbers[0].id);
    }
    if (bkg) setBookings(bkg as Booking[]);
    if (trx) setTransactions(trx as Transaction[]);
    if (gal) setGallery(gal as GalleryItem[]);
    if (stg) {
      setStoreOpen(Boolean(stg.is_open));
      if (Array.isArray(stg.time_slots) && stg.time_slots.length > 0) {
        setTimeSlots(stg.time_slots as string[]);
      }
      if (stg.admin_pin) {
        setCurrentAdminPin(String(stg.admin_pin));
      }
    }
    if (hol) setHolidays(hol as Holiday[]);
    if (rev) setReviews(rev as BarberReview[]);
  }, []);

  const toggleStoreOpen = async () => {
    const nextStatus = !storeOpen;
    setStoreOpen(nextStatus);
    const { error } = await supabase.from('store_settings').upsert({ id: 1, is_open: nextStatus });
    if (error) return notify('Gagal mengubah status toko: ' + error.message);
    notify(nextStatus ? 'Toko sekarang BUKA dan menerima booking.' : 'Toko diset TUTUP sementara.');
  };

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setTodayStr(getTodayStr());
      if (sessionStorage.getItem('azka_admin_auth') === 'true') {
        setAuthenticated(true);
      }
      setCheckingAuth(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchAll();
    });
    return () => {
      active = false;
    };
  }, [authenticated, fetchAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingPin(true);
    const { data: stg } = await supabase
      .from('store_settings')
      .select('admin_pin')
      .eq('id', 1)
      .maybeSingle();
    setVerifyingPin(false);

    const validPin = stg?.admin_pin || process.env.NEXT_PUBLIC_ADMIN_PIN || '123456';
    if (pinInput === validPin) {
      setCurrentAdminPin(validPin);
      sessionStorage.setItem('azka_admin_auth', 'true');
      setAuthenticated(true);
      setPinError('');
    } else {
      setPinError('Sandi / PIN Admin tidak sesuai. Silakan coba kembali.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('azka_admin_auth');
    setAuthenticated(false);
    setPinInput('');
  };

  const activeBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'Menunggu' || b.status === 'Dikonfirmasi').length,
    [bookings]
  );

  const sendToPOS = (b: Booking) => {
    const srv = services.find((s) => s.id === b.service_id);
    const brb = barbers.find((x) => x.id === b.barber_id);
    setLinkedBookingId(b.id);
    setCustomerName(`${b.customer_name} (${formatQueueNumber(b.queue_number, brb?.code)})`);
    setBarberId(b.barber_id || (barbers[0]?.id ?? ''));
    setDiscount(0);
    setCashReceived('');
    setCart(srv ? [{ id: srv.id, name: srv.name, price: srv.price, qty: 1 }] : []);
    setTab('pos');
    notify(`Data ${b.customer_name} dimuat ke Kasir.`);
  };

  const menuItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
    activeBg: string;
    solidBadge: string;
    badgeBg: string;
    badge?: number;
    group: 'utama' | 'operasional';
  }[] = [
    {
      id: 'dashboard',
      label: 'Ringkasan',
      icon: LayoutDashboard,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-700',
      activeBg: 'bg-amber-600 text-white border-amber-600',
      solidBadge: 'bg-amber-600 text-white',
      badgeBg: 'bg-amber-100 text-amber-800',
      group: 'utama',
    },
    {
      id: 'bookings',
      label: 'Booking Masuk',
      icon: CalendarCheck,
      iconBg: 'bg-sky-100',
      iconColor: 'text-sky-700',
      activeBg: 'bg-sky-600 text-white border-sky-600',
      solidBadge: 'bg-sky-600 text-white',
      badgeBg: 'bg-sky-100 text-sky-800',
      badge: activeBookingsCount,
      group: 'utama',
    },
    {
      id: 'pos',
      label: 'Sistem Kasir (POS)',
      icon: CreditCard,
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-700',
      activeBg: 'bg-emerald-600 text-white border-emerald-600',
      solidBadge: 'bg-emerald-600 text-white',
      badgeBg: 'bg-emerald-100 text-emerald-800',
      badge: cart.length > 0 ? cart.reduce((a, b) => a + b.qty, 0) : undefined,
      group: 'utama',
    },
    {
      id: 'recap',
      label: 'Rekap Laporan',
      icon: FileSpreadsheet,
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-700',
      activeBg: 'bg-indigo-600 text-white border-indigo-600',
      solidBadge: 'bg-indigo-600 text-white',
      badgeBg: 'bg-indigo-100 text-indigo-800',
      group: 'utama',
    },
    {
      id: 'services',
      label: 'Harga, Kapster & Setting',
      icon: Scissors,
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-700',
      activeBg: 'bg-violet-600 text-white border-violet-600',
      solidBadge: 'bg-violet-600 text-white',
      badgeBg: 'bg-violet-100 text-violet-800',
      badge: services.length,
      group: 'operasional',
    },
    {
      id: 'gallery',
      label: 'Upload Dokumentasi',
      icon: ImageIcon,
      iconBg: 'bg-rose-100',
      iconColor: 'text-rose-700',
      activeBg: 'bg-rose-600 text-white border-rose-600',
      solidBadge: 'bg-rose-600 text-white',
      badgeBg: 'bg-rose-100 text-rose-800',
      badge: gallery.length,
      group: 'operasional',
    },
  ];

  const operatingHoursLabel = useMemo(() => {
    if (timeSlots.length === 0) return '10:00 - 20:00';
    return `${timeSlots[0]} - ${timeSlots[timeSlots.length - 1]}`;
  }, [timeSlots]);

  if (checkingAuth) {
    return <div className={`${jakartaSans.className} min-h-screen bg-[#F8F7F4]`} />;
  }

  if (!authenticated) {
    return (
      <div
        className={`${jakartaSans.className} ${jetbrainsMono.variable} min-h-screen bg-[#F8F7F4] text-zinc-900 flex items-center justify-center p-4`}
      >
        <form
          onSubmit={handleLogin}
          className="bg-white border border-stone-200 rounded-3xl max-w-sm w-full p-7 sm:p-8 space-y-6 shadow-xl"
        >
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border-2 border-amber-500 text-amber-400 flex items-center justify-center shadow-md">
              <Crown className="w-8 h-8" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.22em] text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-700" /> Restricted Access
              </span>
              <h1 className="font-extrabold text-xl text-zinc-900 mt-2.5 tracking-tight">
                Admin &amp; Kasir AZKA
              </h1>
              <p className="text-xs text-zinc-500 mt-1">
                Masukkan sandi / PIN otorisasi untuk membuka panel
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center absolute left-2.5 top-1/2 -translate-y-1/2">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                type="password"
                maxLength={32}
                placeholder="Masukkan sandi..."
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full text-center tracking-[0.25em] font-[family-name:var(--font-mono)] bg-[#F8F7F4] border border-stone-300 rounded-xl pl-12 pr-4 py-3.5 text-lg font-extrabold text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white transition-colors"
              />
            </div>
            {pinError && (
              <p className="text-xs text-rose-700 text-center font-semibold">{pinError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={verifyingPin}
            className="w-full py-3.5 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <span>{verifyingPin ? 'Memeriksa Sandi...' : 'Buka Control Center'}</span>
            <ChevronRight className="w-4 h-4 text-amber-400" />
          </button>

          <Link
            href="/"
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 pt-1 no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Pelanggan</span>
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div
      className={`${jakartaSans.className} ${jetbrainsMono.variable} min-h-screen bg-[#F8F7F4] text-zinc-900 pb-10`}
    >
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 bg-zinc-900 text-white px-4 py-3.5 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2.5 no-print border border-emerald-500/40">
          <div className="w-6 h-6 rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <span>{toast}</span>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white px-3.5 sm:px-6 py-2.5 sm:py-3 no-print">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-3 no-underline">
            <img
              src="/logo.png"
              alt="Logo AZKA Barbershop"
              className="h-9 sm:h-11 w-auto object-contain"
            />
            <div className="hidden sm:block border-l border-stone-200 pl-3">
              <div className="flex items-center gap-1.5">
                <h1 className="font-extrabold text-base text-zinc-900 leading-none tracking-tight">
                  AZKA BARBERSHOP
                </h1>
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-amber-100 text-amber-700">
                  <Crown className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-[11px] font-semibold text-zinc-500 mt-1">
                Control Center &amp; Point of Sale
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={toggleStoreOpen}
              className={`lg:hidden px-2.5 py-2 rounded-xl text-[11px] font-extrabold border flex items-center gap-1 transition-colors ${
                storeOpen
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-rose-600 border-rose-600 text-white'
              }`}
              title="Ubah Status Toko"
            >
              <Power className="w-3.5 h-3.5" />
              <span>{storeOpen ? 'Buka' : 'Tutup'}</span>
            </button>

            <Link
              href="/"
              className="text-xs font-bold p-2 sm:px-3 sm:py-2 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-100 text-sky-800 flex items-center gap-1.5 transition-colors no-underline"
              title="Lihat Web Utama"
            >
              <span className="hidden sm:inline">Web Utama</span>
              <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
            </Link>

            <button
              onClick={handleLogout}
              className="text-xs font-bold p-2 sm:px-3 sm:py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 flex items-center gap-1.5 transition-colors"
              title="Kunci Dashboard"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden sm:inline">Kunci</span>
            </button>
          </div>
        </div>

        <nav className="lg:hidden mt-2.5 pt-2.5 border-t border-stone-100 grid grid-cols-6 gap-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`relative h-11 rounded-2xl border flex items-center justify-center transition-all ${
                  isActive
                    ? `${item.activeBg} shadow-xs scale-[1.02]`
                    : 'bg-[#F8F7F4] border-stone-200 hover:bg-white'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? 'text-white' : item.iconColor
                  }`}
                />

                {typeof item.badge === 'number' && (
                  <span
                    className={`absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-[family-name:var(--font-mono)] font-extrabold flex items-center justify-center border-2 border-white shadow-xs ${
                      isActive ? 'bg-zinc-900 text-white' : item.solidBadge
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 grid lg:grid-cols-12 gap-5 sm:gap-6">
        <aside className="hidden lg:block lg:col-span-3 space-y-4 no-print">
          <div className="bg-white border border-stone-200 rounded-2xl p-3 space-y-1 shadow-xs">
            <p className="px-3 pt-1.5 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-zinc-400">
              Menu Utama
            </p>

            {menuItems
              .filter((m) => m.group === 'utama')
              .map((item) => {
                const Icon = item.icon;
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition-colors border ${
                      isActive
                        ? item.activeBg
                        : 'border-transparent text-zinc-700 hover:bg-stone-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : `${item.iconBg} ${item.iconColor}`
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`text-[11px] font-[family-name:var(--font-mono)] px-2 py-0.5 rounded-full font-extrabold ${
                          isActive ? 'bg-white text-zinc-900' : item.solidBadge
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

            <p className="px-3 pt-4 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-zinc-400">
              Operasional &amp; Konten
            </p>

            {menuItems
              .filter((m) => m.group === 'operasional')
              .map((item) => {
                const Icon = item.icon;
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition-colors border ${
                      isActive
                        ? item.activeBg
                        : 'border-transparent text-zinc-700 hover:bg-stone-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : `${item.iconBg} ${item.iconColor}`
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`text-[11px] font-[family-name:var(--font-mono)] px-2 py-0.5 rounded-full font-extrabold ${
                          isActive ? 'bg-white text-zinc-900' : item.solidBadge
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          <div className="bg-zinc-900 border border-zinc-800 text-white rounded-2xl p-4 text-xs space-y-3.5 shadow-sm">
            <div className="flex justify-between items-center pb-2.5 border-b border-zinc-800">
              <span className="text-zinc-300 font-semibold flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Power className="w-3.5 h-3.5" />
                </span>
                <span>Status Toko</span>
              </span>
              <button
                onClick={toggleStoreOpen}
                className={`px-3 py-1 rounded-lg font-extrabold transition-colors cursor-pointer ${
                  storeOpen
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
                    : 'bg-rose-600 hover:bg-rose-500 text-white'
                }`}
              >
                {storeOpen ? 'BUKA' : 'TUTUP'}
              </button>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-zinc-400 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5" />
                </span>
                <span>Operasional</span>
              </span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-zinc-100">
                {operatingHoursLabel}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-zinc-400 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <CalendarDays className="w-3.5 h-3.5" />
                </span>
                <span>Tanggal</span>
              </span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-amber-400">
                {todayStr}
              </span>
            </div>
          </div>
        </aside>

        <main className="lg:col-span-9 min-w-0">
          {tab === 'dashboard' && (
            <DashboardTab
              services={services}
              bookings={bookings}
              transactions={transactions}
              gallery={gallery}
              setTab={setTab}
              setTrxPrint={setTrxPrint}
            />
          )}

          {tab === 'bookings' && (
            <BookingsTab
              bookings={bookings}
              services={services}
              barbers={barbers}
              notify={notify}
              fetchAll={fetchAll}
              sendToPOS={sendToPOS}
              setBookingPrint={setBookingPrint}
            />
          )}

          {tab === 'pos' && (
            <PosTab
              todayStr={todayStr}
              services={services}
              barbers={barbers}
              bookings={bookings}
              transactions={transactions}
              cart={cart}
              setCart={setCart}
              customerName={customerName}
              setCustomerName={setCustomerName}
              linkedBookingId={linkedBookingId}
              setLinkedBookingId={setLinkedBookingId}
              barberId={barberId}
              setBarberId={setBarberId}
              discount={discount}
              setDiscount={setDiscount}
              cashReceived={cashReceived}
              setCashReceived={setCashReceived}
              sendToPOS={sendToPOS}
              setTrxPrint={setTrxPrint}
              notify={notify}
              fetchAll={fetchAll}
            />
          )}

          {tab === 'recap' && (
            <RecapTab
              todayStr={todayStr}
              transactions={transactions}
              barbers={barbers}
              setTrxPrint={setTrxPrint}
              notify={notify}
            />
          )}

          {tab === 'services' && (
            <ServicesTab
              todayStr={todayStr}
              services={services}
              barbers={barbers}
              reviews={reviews}
              holidays={holidays}
              timeSlots={timeSlots}
              currentAdminPin={currentAdminPin}
              notify={notify}
              fetchAll={fetchAll}
            />
          )}

          {tab === 'gallery' && (
            <GalleryTab
              barbers={barbers}
              gallery={gallery}
              notify={notify}
              fetchAll={fetchAll}
            />
          )}
        </main>
      </div>

      <PrintModals
        bookingPrint={bookingPrint}
        setBookingPrint={setBookingPrint}
        trxPrint={trxPrint}
        setTrxPrint={setTrxPrint}
        services={services}
      />
    </div>
  );
}