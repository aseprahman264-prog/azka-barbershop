'use client';

import React, { useState, useMemo } from 'react';
import { supabase, formatRupiah, formatQueueNumber } from '@/lib/supabase';
import {
  Search,
  Printer,
  CreditCard,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Scissors,
  Hash,
  UserCheck,
  Inbox,
  Ticket,
  BadgeCheck,
  Hourglass,
  Ban,
} from 'lucide-react';

interface Service {
  id: string;
  name: string;
  price: number;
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

interface BookingsTabProps {
  bookings: Booking[];
  services: Service[];
  barbers: Barber[];
  notify: (msg: string) => void;
  fetchAll: () => void;
  sendToPOS: (booking: Booking) => void;
  setBookingPrint: (booking: Booking) => void;
}

const STATUS_FILTERS: {
  label: string;
  activeBg: string;
  badgeBg: string;
}[] = [
  {
    label: 'Semua',
    activeBg: 'bg-zinc-900 text-white border-zinc-900',
    badgeBg: 'bg-stone-200 text-zinc-800',
  },
  {
    label: 'Menunggu',
    activeBg: 'bg-amber-600 text-white border-amber-600',
    badgeBg: 'bg-amber-100 text-amber-800',
  },
  {
    label: 'Dikonfirmasi',
    activeBg: 'bg-sky-600 text-white border-sky-600',
    badgeBg: 'bg-sky-100 text-sky-800',
  },
  {
    label: 'Selesai',
    activeBg: 'bg-emerald-600 text-white border-emerald-600',
    badgeBg: 'bg-emerald-100 text-emerald-800',
  },
  {
    label: 'Batal',
    activeBg: 'bg-rose-600 text-white border-rose-600',
    badgeBg: 'bg-rose-100 text-rose-800',
  },
];

// Ikon WhatsApp Solid
function WhatsAppIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.458 3.475 1.328 4.988L2 22l5.188-1.361a9.927 9.927 0 0 0 4.843 1.258h.004c5.515 0 9.969-4.454 9.969-9.97A9.936 9.936 0 0 0 19.08 4.918 9.903 9.903 0 0 0 12.031 2zm5.822 14.129c-.245.691-1.425 1.322-1.976 1.404-.507.075-1.148.107-1.852-.116-.428-.136-.977-.318-1.678-.621-2.952-1.275-4.88-4.247-5.027-4.444-.148-.196-1.201-1.598-1.201-3.049 0-1.451.76-2.164 1.03-2.459.27-.295.589-.369.786-.369.196 0 .393.002.565.01.181.009.424-.069.663.506.245.591.835 2.041.909 2.189.073.148.122.32.024.516-.098.197-.147.32-.295.492-.147.172-.31.384-.442.516-.147.147-.301.307-.129.602.172.295.764 1.26 1.64 2.041 1.127 1.005 2.077 1.317 2.372 1.464.295.148.467.123.639-.074.172-.196.737-.86.934-1.155.196-.295.393-.246.663-.147.27.098 1.719.811 2.014.958.295.148.491.221.565.344.073.123.073.713-.172 1.404z" />
    </svg>
  );
}

export default function BookingsTab({
  bookings,
  services,
  barbers,
  notify,
  fetchAll,
  sendToPOS,
  setBookingPrint,
}: BookingsTabProps) {
  const [bookingFilter, setBookingFilter] = useState('Semua');
  const [bookingSearch, setBookingSearch] = useState('');

  const updateBookingStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('bookings').update({ status }).eq('id', id);
    if (error) return notify('Gagal mengubah status: ' + error.message);
    notify(`Status reservasi ${id} diubah menjadi ${status}.`);
    fetchAll();
  };

  const openWhatsApp = (b: Booking) => {
    const srv = services.find((s) => s.id === b.service_id);
    const brb = barbers.find((x) => x.id === b.barber_id);
    const queueLabel = formatQueueNumber(b.queue_number, brb?.code);
    const reviewUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/review?booking=${encodeURIComponent(b.id)}`
        : '';

    const text =
      b.status === 'Selesai'
        ? `Halo *${b.customer_name}*, terima kasih sudah berkunjung ke *AZKA BARBERSHOP*!\n\nYuk bantu nilai pelayanan *${brb?.name || 'Kapster kami'}* melalui link berikut:\n${reviewUrl}`
        : `Halo *${b.customer_name}*, pengingat jadwal *AZKA BARBERSHOP*:\nNo. Antrean: *${queueLabel}*\nJadwal: *${b.booking_date} pukul ${b.booking_time} WIB*\nLayanan: *${srv?.name || '-'}*\nKapster: *${brb?.name || '-'}*`;

    const phone = (b.whatsapp || '').replace(/^0/, '62').replace(/\D/g, '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Semua: bookings.length,
      Menunggu: 0,
      Dikonfirmasi: 0,
      Selesai: 0,
      Batal: 0,
    };
    bookings.forEach((b) => {
      if (counts[b.status] !== undefined) {
        counts[b.status] += 1;
      }
    });
    return counts;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.toLowerCase().trim();
    return bookings.filter((b) => {
      const matchStatus = bookingFilter === 'Semua' || b.status === bookingFilter;
      if (!matchStatus) return false;
      if (!q) return true;

      const brb = barbers.find((x) => x.id === b.barber_id);
      const qCode = formatQueueNumber(b.queue_number, brb?.code).toLowerCase();

      return (
        b.customer_name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        qCode.includes(q) ||
        (b.whatsapp && b.whatsapp.includes(q))
      );
    });
  }, [bookings, barbers, bookingFilter, bookingSearch]);

  const renderStatusBadge = (status: string, extraClass = '') => {
    if (status === 'Selesai') {
      return (
        <span
          className={`inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold px-3 py-2 rounded-xl bg-emerald-600 text-white shrink-0 ${extraClass}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Selesai</span>
        </span>
      );
    }
    if (status === 'Dikonfirmasi') {
      return (
        <span
          className={`inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold px-3 py-2 rounded-xl bg-sky-600 text-white shrink-0 ${extraClass}`}
        >
          <BadgeCheck className="w-3.5 h-3.5" />
          <span>Dikonfirmasi</span>
        </span>
      );
    }
    if (status === 'Batal') {
      return (
        <span
          className={`inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold px-3 py-2 rounded-xl bg-rose-600 text-white shrink-0 ${extraClass}`}
        >
          <Ban className="w-3.5 h-3.5" />
          <span>Batal</span>
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold px-3 py-2 rounded-xl bg-amber-500 text-zinc-950 shrink-0 ${extraClass}`}
      >
        <Hourglass className="w-3.5 h-3.5" />
        <span>{status}</span>
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* HEADER & FILTER CARD */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 leading-tight">
                Manajemen Booking Masuk
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-500 mt-0.5">
                Konfirmasi antrean, cetak tiket, atau proses pembayaran ke kasir
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama, kode, atau A001..."
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F8F7F4] border border-stone-300 text-xs font-semibold text-zinc-900 focus:outline-none focus:border-sky-600 focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* FILTER TABS RAPI SEJAJAR */}
        <div className="grid grid-cols-5 sm:flex sm:flex-wrap gap-1.5 sm:gap-2 pt-1">
          {STATUS_FILTERS.map((item) => {
            const isActive = bookingFilter === item.label;
            const count = statusCounts[item.label] ?? 0;
            return (
              <button
                key={item.label}
                onClick={() => setBookingFilter(item.label)}
                className={`px-1.5 py-2 sm:px-3.5 sm:py-2 rounded-xl border flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-colors ${
                  isActive
                    ? item.activeBg
                    : 'bg-[#F8F7F4] text-zinc-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                <span
                  className={`text-[11px] sm:text-xs font-[family-name:var(--font-mono)] px-1.5 py-0.5 rounded-md font-extrabold leading-none ${
                    isActive ? 'bg-white text-zinc-900' : item.badgeBg
                  }`}
                >
                  {count}
                </span>
                <span className="text-[10px] sm:text-xs font-bold tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* DAFTAR KARTU BOOKING */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-2 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 text-zinc-400 flex items-center justify-center mx-auto">
            <Inbox className="w-6 h-6" />
          </div>
          <p className="font-bold text-sm text-zinc-800">Tidak ada data booking</p>
          <p className="text-xs text-zinc-500">
            Belum ada reservasi yang cocok dengan filter atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((b) => {
            const srv = services.find((s) => s.id === b.service_id);
            const brb = barbers.find((x) => x.id === b.barber_id);
            const queueCode = formatQueueNumber(b.queue_number, brb?.code);

            return (
              <div
                key={b.id}
                className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4"
              >
                {/* KIRI: INFO PELANGGAN & LAYANAN */}
                <div className="flex-1 space-y-2.5 min-w-0">
                  {/* BARIS ATAS: KODE ANTREAN & KODE BOOKING */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold px-2.5 py-1 rounded-lg bg-zinc-900 text-amber-400 inline-flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      <span>{queueCode}</span>
                    </span>

                    <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                      <Ticket className="w-3 h-3 text-amber-700" />
                      <span>{b.id}</span>
                    </span>
                  </div>

                  {/* NAMA & NOMOR WHATSAPP BERDAMPINGAN + ICON WA */}
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-base text-zinc-900">
                      {b.customer_name}
                    </h3>
                    {b.whatsapp && (
                      <button
                        type="button"
                        onClick={() => openWhatsApp(b)}
                        title={
                          b.status === 'Selesai'
                            ? 'Kirim Link Penilaian Kapster ke WA Pelanggan'
                            : 'Hubungi Pelanggan via WhatsApp'
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-[family-name:var(--font-mono)]">{b.whatsapp}</span>
                      </button>
                    )}
                  </div>

                  {/* Detail Layanan, Kapster & Jadwal */}
                  <div className="grid sm:flex sm:flex-wrap gap-1.5 sm:gap-2.5 text-xs text-zinc-600 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 bg-[#F8F7F4] border border-stone-200/80 px-2.5 py-1.5 rounded-lg">
                      <Scissors className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                      <strong className="text-zinc-900">{srv?.name || '-'}</strong>
                      <span className="font-[family-name:var(--font-mono)] font-extrabold text-emerald-700">
                        ({formatRupiah(srv?.price || 0)})
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-1.5 bg-[#F8F7F4] border border-stone-200/80 px-2.5 py-1.5 rounded-lg">
                      <UserCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Kapster:</span>
                      <strong className="text-zinc-900">{brb?.name || '-'}</strong>
                    </span>

                    <span className="inline-flex items-center gap-1.5 bg-[#F8F7F4] border border-stone-200/80 px-2.5 py-1.5 rounded-lg">
                      <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <strong className="text-zinc-900">{b.booking_date}</strong>
                      <strong className="font-[family-name:var(--font-mono)] text-sky-700">
                        {b.booking_time} WIB
                      </strong>
                    </span>
                  </div>

                  {b.notes && (
                    <p className="text-xs text-zinc-500 bg-amber-50/70 border border-amber-200/70 px-3 py-1.5 rounded-lg">
                      Catatan: <span className="font-semibold text-zinc-800">{b.notes}</span>
                    </p>
                  )}
                </div>

                {/* KANAN BAWAH (HP) / KANAN (DESKTOP): TOMBOL AKSI & STATUS */}
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setBookingPrint(b)}
                      className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-300 text-zinc-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-700" />
                      <span>Struk</span>
                    </button>

                    {b.status === 'Menunggu' && (
                      <button
                        onClick={() => updateBookingStatus(b.id, 'Dikonfirmasi')}
                        className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Konfirmasi</span>
                      </button>
                    )}

                    {b.status !== 'Selesai' && b.status !== 'Batal' && (
                      <>
                        <button
                          onClick={() => sendToPOS(b)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Ke Kasir</span>
                        </button>

                        <button
                          onClick={() => updateBookingStatus(b.id, 'Batal')}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Batal</span>
                        </button>
                      </>
                    )}
                  </div>

                  {/* BADGE STATUS DI KANAN BAWAH PADA HP */}
                  {renderStatusBadge(b.status, 'ml-auto lg:ml-0')}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}