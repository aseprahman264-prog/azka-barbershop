'use client';

import React, { useMemo } from 'react';
import { formatQueueNumber } from '@/lib/supabase';
import {
  Radio,
  Hash,
  Clock,
  UserCheck,
  ArrowUpRight,
  CalendarCheck,
} from 'lucide-react';

interface Barber {
  id: string;
  name: string;
  code?: string;
  available: boolean;
}

interface Booking {
  id: string;
  queue_number: number;
  customer_name: string;
  barber_id: string;
  booking_date: string;
  booking_time: string;
  status: string;
}

interface LiveQueueSectionProps {
  todayStr: string;
  bookings: Booking[];
  barbers: Barber[];
  onSelectBarberForBooking: (barberId: string) => void;
}

const NEXT_CARD_STYLES = [
  {
    badge: 'bg-amber-600 text-white',
    border: 'hover:border-amber-500',
  },
  {
    badge: 'bg-sky-600 text-white',
    border: 'hover:border-sky-500',
  },
  {
    badge: 'bg-violet-600 text-white',
    border: 'hover:border-violet-500',
  },
];

export default function LiveQueueSection({
  todayStr,
  bookings,
  barbers,
  onSelectBarberForBooking,
}: LiveQueueSectionProps) {
  const todayQueue = useMemo(() => {
    if (!todayStr) return [];
    return bookings
      .filter((b) => b.booking_date === todayStr && b.status !== 'Batal')
      .sort((a, b) => a.queue_number - b.queue_number);
  }, [bookings, todayStr]);

  const nextPerBarber = useMemo(() => {
    return barbers.map((brb) => {
      const countForBarber = bookings.filter(
        (b) => b.booking_date === todayStr && b.barber_id === brb.id
      ).length;
      return {
        ...brb,
        nextCode: formatQueueNumber(countForBarber + 1, brb.code),
      };
    });
  }, [barbers, bookings, todayStr]);

  return (
    <section id="antrean" className="py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6">
        <div className="bg-white border border-stone-200 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xs space-y-5">
          {/* HEADER & NEXT QUEUE PER KAPSTER */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 sm:pb-5 border-b border-stone-200">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Radio className="w-5 h-5" />
              </span>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  <span>Live Queue</span>
                  <span>•</span>
                  <span className="font-[family-name:var(--font-mono)]">
                    {todayStr || 'Hari Ini'}
                  </span>
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-zinc-900 mt-0.5 tracking-tight">
                  Nomor Antrean Hari Ini
                </h2>
              </div>
            </div>

            {/* RINGKASAN NOMOR ANTREAN BERIKUTNYA PER KAPSTER (3 KOLOM SEJAJAR DI HP) */}
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2">
              {nextPerBarber.map((b, idx) => {
                const style = NEXT_CARD_STYLES[idx % NEXT_CARD_STYLES.length];
                return (
                  <a
                    key={b.id}
                    href="#booking"
                    onClick={() => onSelectBarberForBooking(b.id)}
                    className={`bg-[#F8F7F4] hover:bg-white border border-stone-200 ${style.border} p-2.5 sm:px-3.5 sm:py-2.5 rounded-xl flex flex-col justify-between transition-colors no-underline`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[9px] sm:text-[10px] font-extrabold px-1.5 py-0.5 rounded ${style.badge}`}
                      >
                        NEXT
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                    </div>
                    <div className="mt-1.5">
                      <p className="text-[10px] sm:text-xs text-zinc-600 font-bold truncate">
                        {b.name}
                      </p>
                      <p className="font-[family-name:var(--font-mono)] text-sm sm:text-lg font-extrabold text-zinc-900 leading-tight">
                        {b.nextCode}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>

          {/* DAFTAR ANTREAN HARI INI */}
          {todayQueue.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm text-zinc-600">
                Belum ada antrean hari ini. Pilih kapster favoritmu dan dapatkan nomor urut{' '}
                <strong className="text-amber-800 font-[family-name:var(--font-mono)]">
                  001
                </strong>{' '}
                sekarang!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
              {todayQueue.map((q) => {
                const brb = barbers.find((x) => x.id === q.barber_id);
                const statusBadge =
                  q.status === 'Selesai'
                    ? 'bg-emerald-600 text-white'
                    : q.status === 'Dikonfirmasi'
                    ? 'bg-sky-600 text-white'
                    : 'bg-amber-500 text-zinc-950';

                return (
                  <div
                    key={q.id}
                    className="p-3 sm:p-4 rounded-2xl bg-[#F8F7F4] border border-stone-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-[family-name:var(--font-mono)] text-sm sm:text-base font-extrabold px-2 py-0.5 rounded-lg bg-zinc-900 text-amber-400 inline-flex items-center gap-0.5">
                        <Hash className="w-3 h-3" />
                        <span>{formatQueueNumber(q.queue_number, brb?.code)}</span>
                      </span>

                      <span
                        className={`text-[9px] sm:text-[10px] font-extrabold px-2 py-0.5 rounded-md ${statusBadge}`}
                      >
                        {q.status}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm font-extrabold text-zinc-900 truncate pt-0.5">
                      {q.customer_name.split(' ')[0]}
                    </p>

                    <div className="flex items-center justify-between text-[10px] sm:text-xs text-zinc-500 pt-0.5">
                      <span className="font-[family-name:var(--font-mono)] font-bold text-zinc-700 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-600" />
                        <span>{q.booking_time}</span>
                      </span>
                      <span className="font-bold text-zinc-600 truncate inline-flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-amber-600 shrink-0" />
                        <span className="truncate">{brb?.name || '-'}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}