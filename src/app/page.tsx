'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { supabase, formatQueueNumber, getTodayStr } from '@/lib/supabase';
import { CheckCircle2, X, ShieldCheck, Crown } from 'lucide-react';
import Link from 'next/link';

import NavbarHero from '@/components/home/NavbarHero';
import LiveQueueSection from '@/components/home/LiveQueueSection';
import PriceListSection from '@/components/home/PriceListSection';
import BarbersGallerySection from '@/components/home/BarbersGallerySection';
import BookingSection from '@/components/home/BookingSection';
import HomeModals from '@/components/home/HomeModals';

interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  description?: string;
  popular?: boolean;
  active?: boolean;
  image_url?: string | null;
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
  whatsapp: string;
  service_id: string;
  barber_id: string;
  booking_date: string;
  booking_time: string;
  notes?: string;
  status: string;
  created_at?: string;
}

interface GalleryItem {
  id: string | number;
  title: string;
  tag: string;
  barber_name?: string;
  barber?: string;
  description?: string;
  desc?: string;
  image_url?: string;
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
  customer_name: string;
  rating: number;
  comment?: string;
  created_at?: string;
}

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

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    title: 'Textured Crop + Mid Skin Fade',
    barber: 'Mas Reza',
    tag: 'Fade',
    desc: 'Potongan modern dengan tekstur bagian atas dan gradasi samping bersih.',
    image_url: '',
  },
  {
    id: 2,
    title: 'Classic Side Part Executive',
    barber: 'Bang Azka',
    tag: 'Classic',
    desc: 'Tampilan rapi dan berwibawa untuk profesional kantoran maupun acara formal.',
    image_url: '',
  },
  {
    id: 3,
    title: 'Two Block Comma Hair',
    barber: 'Mas Dimas',
    tag: 'Modern',
    desc: 'Gaya Korean trend dengan volume natural yang mudah diatur sehari-hari.',
    image_url: '',
  },
];

const ACTIVE_BOOKING_KEY = 'azka_active_booking_id';

export default function HomePage() {
  const [todayStr, setTodayStr] = useState<string>('');
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [reviews, setReviews] = useState<BarberReview[]>([]);
  const [storeStatus, setStoreStatus] = useState<{
    is_open: boolean;
    open_hours: string;
    closed_message: string;
    time_slots?: string[];
  }>({
    is_open: true,
    open_hours: '10:00 – 20:00 WIB',
    closed_message: 'Maaf, AZKA BARBERSHOP sedang tutup sementara.',
  });
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    serviceId: '',
    barberId: '',
    date: '',
    time: '',
    customerName: '',
    whatsapp: '',
    notes: '',
  });

  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [lockedBooking, setLockedBooking] = useState<Booking | null>(null);
  const [checkOpen, setCheckOpen] = useState(false);

  const showSuccessAlert = (msg: string) => {
    setSuccessBanner(msg);
    setTimeout(() => setSuccessBanner(null), 5000);
  };

  const fetchData = useCallback(async () => {
    try {
      const [
        { data: srv },
        { data: brb },
        { data: bkg },
        { data: gal },
        { data: stg },
        { data: hol },
        { data: rev },
      ] = await Promise.all([
        supabase.from('services').select('*').eq('active', true).order('price'),
        supabase.from('barbers').select('*').order('created_at'),
        supabase.from('bookings').select('*').order('created_at', { ascending: false }),
        supabase.from('gallery').select('*').order('created_at', { ascending: false }),
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('holidays').select('*').order('holiday_date'),
        supabase.from('barber_reviews').select('*').order('created_at', { ascending: false }),
      ]);

      if (srv && srv.length > 0) {
        const typedServices = srv as Service[];
        setServices(typedServices);
        setForm((p) => ({ ...p, serviceId: p.serviceId || typedServices[0].id }));
      }
      if (brb && brb.length > 0) {
        const typedBarbers = brb as Barber[];
        setBarbers(typedBarbers);
        const avail = typedBarbers.find((b) => b.available);
        if (avail) setForm((p) => ({ ...p, barberId: p.barberId || avail.id }));
      }
      if (bkg) {
        const typedBookings = bkg as Booking[];
        setBookings(typedBookings);

        if (typeof window !== 'undefined') {
          const savedId = localStorage.getItem(ACTIVE_BOOKING_KEY);
          if (savedId) {
            const alreadyReviewed = localStorage.getItem(`azka_reviewed_${savedId}`) === 'true';
            const match = typedBookings.find((b) => b.id === savedId);
            if (match && match.status !== 'Batal' && !alreadyReviewed) {
              setLockedBooking(match);
            } else {
              localStorage.removeItem(ACTIVE_BOOKING_KEY);
              setLockedBooking(null);
            }
          }
        }
      }
      if (gal && gal.length > 0) {
        setGallery(gal as GalleryItem[]);
      } else {
        setGallery(GALLERY_ITEMS);
      }
      if (stg) {
        const dynamicSlots =
          Array.isArray(stg.time_slots) && stg.time_slots.length > 0
            ? (stg.time_slots as string[])
            : undefined;
        setStoreStatus({
          is_open: Boolean(stg.is_open),
          open_hours:
            stg.open_hours ||
            (dynamicSlots
              ? `${dynamicSlots[0]} – ${dynamicSlots[dynamicSlots.length - 1]} WIB`
              : '10:00 – 20:00 WIB'),
          closed_message: stg.closed_message || 'Maaf, toko sedang tutup sementara.',
          time_slots: dynamicSlots,
        });
      }
      if (hol) setHolidays(hol as Holiday[]);
      if (rev) setReviews(rev as BarberReview[]);
    } catch (err) {
      console.error('Gagal memuat data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const today = getTodayStr();
    Promise.resolve().then(() => {
      if (!active) return;
      setTodayStr(today);
      setForm((p) => ({ ...p, date: today }));
      fetchData();
    });
    return () => {
      active = false;
    };
  }, [fetchData]);

  // Pantau perubahan status booking secara real-time + polling cadangan tiap 4 detik
  useEffect(() => {
    if (!lockedBooking) return;

    const channel = supabase
      .channel(`track-booking-${lockedBooking.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
          filter: `id=eq.${lockedBooking.id}`,
        },
        (payload) => {
          const updated = payload.new as Booking;
          if (updated.status === 'Batal') {
            localStorage.removeItem(ACTIVE_BOOKING_KEY);
            setLockedBooking(null);
            showSuccessAlert('Reservasi Anda dibatalkan. Kembali ke halaman utama.');
          } else {
            setLockedBooking(updated);
          }
          fetchData();
        }
      )
      .subscribe();

    const interval = setInterval(async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', lockedBooking.id)
        .maybeSingle();
      if (data) {
        const latest = data as Booking;
        if (latest.status === 'Batal') {
          localStorage.removeItem(ACTIVE_BOOKING_KEY);
          setLockedBooking(null);
        } else if (latest.status !== lockedBooking.status) {
          setLockedBooking(latest);
          fetchData();
        }
      }
    }, 4000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [lockedBooking, fetchData]);

  const handleBookingSuccess = (data: Booking, barberCode?: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_BOOKING_KEY, data.id);
    }
    setLockedBooking(data);
    showSuccessAlert(
      `Booking Berhasil! Nomor Antrean ${formatQueueNumber(data.queue_number, barberCode)}. Layar akan otomatis beralih ke penilaian setelah selesai cukur.`
    );
    setForm((p) => ({ ...p, time: '', customerName: '', whatsapp: '', notes: '' }));
    fetchData();
  };

  const handleSelectTicketFromSearch = (found: Booking) => {
    const alreadyReviewed =
      typeof window !== 'undefined' &&
      localStorage.getItem(`azka_reviewed_${found.id}`) === 'true';

    if (found.status !== 'Batal' && !alreadyReviewed && typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_BOOKING_KEY, found.id);
    }
    setLockedBooking(found);
  };

  const handleReviewCompleted = (bookingId: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`azka_reviewed_${bookingId}`, 'true');
      localStorage.removeItem(ACTIVE_BOOKING_KEY);
    }
    setLockedBooking(null);
    showSuccessAlert('Terima kasih! Penilaian Anda berhasil disimpan & langsung tampil real-time.');
    fetchData();
  };

  return (
    <div
      className={`${jakartaSans.className} ${jetbrainsMono.variable} min-h-screen bg-[#F8F7F4] text-zinc-900 selection:bg-amber-200 selection:text-zinc-900`}
    >
      {/* FLOATING SUCCESS ALERT BANNER */}
      {successBanner && (
        <div className="fixed bottom-4 left-4 right-4 sm:bottom-auto sm:top-20 sm:left-1/2 sm:-translate-x-1/2 z-50 sm:w-[92%] max-w-lg bg-zinc-900 text-white px-4 py-3.5 rounded-2xl shadow-xl border border-emerald-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-zinc-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* NAVBAR & HERO */}
      <NavbarHero
        storeStatus={storeStatus}
        onOpenCheckTicket={() => setCheckOpen(true)}
      />

      {/* ANTREAN LIVE PER KAPSTER */}
      <LiveQueueSection
        todayStr={todayStr}
        bookings={bookings}
        barbers={barbers}
        onSelectBarberForBooking={(barberId) =>
          setForm((p) => ({ ...p, barberId, time: '' }))
        }
      />

      {/* PRICE LIST */}
      <PriceListSection
        services={services}
        loading={loading}
        onSelectService={(serviceId) => setForm((p) => ({ ...p, serviceId }))}
      />

      {/* TIM KAPSTER, RATING REAL-TIME & GALERI */}
      <BarbersGallerySection
        barbers={barbers}
        reviews={reviews}
        gallery={gallery}
      />

      {/* FORM BOOKING */}
      <BookingSection
        todayStr={todayStr}
        services={services}
        barbers={barbers}
        bookings={bookings}
        holidays={holidays}
        storeStatus={storeStatus}
        form={form}
        setForm={setForm}
        onBookingSuccess={handleBookingSuccess}
      />

      {/* FOOTER (SOLID LUXURY) */}
      <footer className="bg-zinc-900 border-t border-zinc-800 py-10 px-4 text-center text-xs text-zinc-400 space-y-3">
        <div className="inline-flex items-center gap-1.5 text-amber-400 font-extrabold tracking-tight text-sm">
          <Crown className="w-4 h-4" />
          <span>AZKA BARBERSHOP</span>
        </div>
        <p className="text-zinc-300 font-medium">
          Jl. Raya Tugubandung No. 88 • Buka{' '}
          <span className="font-[family-name:var(--font-mono)] font-bold text-white">
            {storeStatus.open_hours}
          </span>
        </p>
        <div className="pt-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-amber-600 text-amber-400 hover:text-white font-extrabold text-xs transition-colors no-underline"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Dashboard Admin &amp; Kasir</span>
          </Link>
        </div>
      </footer>

      {/* LAYAR TERTAHAN E-TICKET -> OTOMATIS SWITCHING KE PENILAIAN -> KEMBALI KE UTAMA */}
      <HomeModals
        services={services}
        barbers={barbers}
        bookings={bookings}
        lockedBooking={lockedBooking}
        onSelectTicketFromSearch={handleSelectTicketFromSearch}
        onReviewCompleted={handleReviewCompleted}
        onCloseLockedModal={() => setLockedBooking(null)}
        checkOpen={checkOpen}
        setCheckOpen={setCheckOpen}
      />
    </div>
  );
}