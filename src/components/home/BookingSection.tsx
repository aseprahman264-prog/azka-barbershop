'use client';

import React, { useState, useMemo } from 'react';
import { supabase, formatRupiah, formatQueueNumber } from '@/lib/supabase';
import {
  Store,
  CalendarOff,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Hash,
  AlertCircle,
  Scissors,
  UserCheck,
  Calendar,
  Clock,
} from 'lucide-react';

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

interface Service {
  id: string;
  name: string;
  price: number;
  duration?: number;
}

interface Barber {
  id: string;
  name: string;
  role: string;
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
}

interface Holiday {
  id: string;
  holiday_date: string;
  barber_id?: string | null;
  reason: string;
}

interface BookingSectionProps {
  todayStr: string;
  services: Service[];
  barbers: Barber[];
  bookings: Booking[];
  holidays: Holiday[];
  storeStatus: {
    is_open: boolean;
    open_hours: string;
    closed_message: string;
    time_slots?: string[];
  };
  form: {
    serviceId: string;
    barberId: string;
    date: string;
    time: string;
    customerName: string;
    whatsapp: string;
    notes: string;
  };
  setForm: React.Dispatch<
    React.SetStateAction<{
      serviceId: string;
      barberId: string;
      date: string;
      time: string;
      customerName: string;
      whatsapp: string;
      notes: string;
    }>
  >;
  onBookingSuccess: (bookingData: Booking, barberCode?: string) => void;
}

export default function BookingSection({
  todayStr,
  services,
  barbers,
  bookings,
  holidays,
  storeStatus,
  form,
  setForm,
  onBookingSuccess,
}: BookingSectionProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeTimeSlots = useMemo(() => {
    if (storeStatus.time_slots && storeStatus.time_slots.length > 0) {
      return storeStatus.time_slots;
    }
    return DEFAULT_TIME_SLOTS;
  }, [storeStatus.time_slots]);

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === form.barberId),
    [barbers, form.barberId]
  );

  const previewQueueCode = useMemo(() => {
    if (!form.date || !form.barberId) return formatQueueNumber(1, selectedBarber?.code);
    const countForBarber = bookings.filter(
      (b) => b.booking_date === form.date && b.barber_id === form.barberId
    ).length;
    return formatQueueNumber(countForBarber + 1, selectedBarber?.code);
  }, [bookings, form.date, form.barberId, selectedBarber]);

  const bookedSlots = useMemo(() => {
    return bookings
      .filter(
        (b) =>
          b.barber_id === form.barberId &&
          b.booking_date === form.date &&
          b.status !== 'Batal'
      )
      .map((b) => b.booking_time);
  }, [bookings, form.barberId, form.date]);

  const activeHolidayNotice = useMemo(() => {
    if (!form.date) return null;
    const storeHoliday = holidays.find((h) => h.holiday_date === form.date && !h.barber_id);
    if (storeHoliday) {
      return `Toko libur pada tanggal ${form.date} (${storeHoliday.reason}). Silakan pilih tanggal lain.`;
    }
    const barberHoliday = holidays.find(
      (h) => h.holiday_date === form.date && h.barber_id === form.barberId
    );
    if (barberHoliday) {
      return `${selectedBarber?.name || 'Kapster'} sedang libur pada ${form.date} (${barberHoliday.reason}). Pilih kapster atau tanggal lain.`;
    }
    return null;
  }, [holidays, form.date, form.barberId, selectedBarber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeStatus.is_open) return setErrorMsg('Maaf, booking sedang ditutup karena toko tutup.');
    if (activeHolidayNotice) return setErrorMsg(activeHolidayNotice);
    if (!form.serviceId) return setErrorMsg('Pilih layanan terlebih dahulu.');
    if (!form.barberId) return setErrorMsg('Pilih kapster terlebih dahulu.');
    if (!form.time) return setErrorMsg('Pilih jam kedatangan terlebih dahulu.');
    if (!form.customerName.trim() || !form.whatsapp.trim()) {
      return setErrorMsg('Nama lengkap dan nomor WhatsApp wajib diisi.');
    }

    setErrorMsg('');
    setSubmitting(true);

    const { count } = await supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('booking_date', form.date)
      .eq('barber_id', form.barberId);

    const queueNumber = (count || 0) + 1;
    const formattedCode = formatQueueNumber(queueNumber, selectedBarber?.code);
    const dateCompact = form.date.replace(/-/g, '');
    const bookingId = `AZK-${dateCompact}-${formattedCode}-${Math.floor(10 + Math.random() * 89)}`;

    const payload = {
      id: bookingId,
      queue_number: queueNumber,
      customer_name: form.customerName.trim(),
      whatsapp: form.whatsapp.trim(),
      service_id: form.serviceId,
      barber_id: form.barberId,
      booking_date: form.date,
      booking_time: form.time,
      notes: form.notes.trim(),
      status: 'Menunggu',
    };

    const { data, error } = await supabase.from('bookings').insert(payload).select().single();
    setSubmitting(false);

    if (error) {
      setErrorMsg('Gagal menyimpan booking: ' + error.message);
      return;
    }

    onBookingSuccess(data as Booking, selectedBarber?.code);
  };

  return (
    <section id="booking" className="max-w-4xl mx-auto px-3.5 sm:px-6 py-12 sm:py-16">
      <div className="bg-white border border-stone-200 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-4 sm:pb-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em]">
              <CalendarCheck className="w-3.5 h-3.5 text-amber-700" />
              <span>Reservasi Online</span>
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
              Booking Jadwal Cukur
            </h2>
          </div>

          <div className="flex items-center gap-2 self-start">
            <span className="px-3 py-1.5 rounded-xl bg-zinc-900 text-amber-400 font-[family-name:var(--font-mono)] text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1">
              <Hash className="w-3.5 h-3.5" />
              <span>No: {previewQueueCode}</span>
            </span>

            <span
              className={`px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 ${
                storeStatus.is_open
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {storeStatus.is_open ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Buka</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Tutup</span>
                </>
              )}
            </span>
          </div>
        </div>

        {!storeStatus.is_open ? (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center mx-auto">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-base sm:text-lg text-rose-950">
              AZKA BARBERSHOP Sedang Tutup
            </h3>
            <p className="text-xs sm:text-sm text-rose-800 max-w-md mx-auto">
              {storeStatus.closed_message}
            </p>
            <p className="text-xs font-extrabold text-rose-700 pt-1">
              Jam Operasional: {storeStatus.open_hours}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            {/* 1. PILIH LAYANAN */}
            <div>
              <label className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-zinc-900 mb-2.5">
                <span className="w-6 h-6 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Scissors className="w-3.5 h-3.5" />
                </span>
                <span>1. Pilih Layanan</span>
              </label>
              <div className="grid sm:grid-cols-2 gap-2 sm:gap-2.5">
                {services.map((s) => {
                  const selected = form.serviceId === s.id;
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setForm((p) => ({ ...p, serviceId: s.id }))}
                      className={`p-3 sm:p-3.5 rounded-xl border text-left flex justify-between items-center gap-2 transition-colors ${
                        selected
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'bg-[#F8F7F4] border-stone-200 text-zinc-800 hover:border-amber-500 hover:bg-white'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-extrabold truncate">
                        {s.name}
                      </span>
                      <span
                        className={`font-[family-name:var(--font-mono)] text-xs sm:text-sm font-extrabold shrink-0 ${
                          selected ? 'text-amber-100' : 'text-emerald-700'
                        }`}
                      >
                        {formatRupiah(s.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. PILIH KAPSTER (3 KOLOM SEJAJAR DI HP & DESKTOP) */}
            <div>
              <label className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-zinc-900 mb-2.5">
                <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <UserCheck className="w-3.5 h-3.5" />
                </span>
                <span>2. Pilih Kapster</span>
              </label>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {barbers.map((b) => {
                  const selected = form.barberId === b.id;
                  return (
                    <button
                      type="button"
                      disabled={!b.available}
                      key={b.id}
                      onClick={() => setForm((p) => ({ ...p, barberId: b.id, time: '' }))}
                      className={`p-2.5 sm:p-3.5 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                        !b.available
                          ? 'opacity-45 cursor-not-allowed bg-stone-100 border-stone-200'
                          : selected
                          ? 'bg-zinc-900 border-zinc-900 text-white'
                          : 'bg-[#F8F7F4] border-stone-200 hover:border-amber-500 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        {b.code && (
                          <span
                            className={`font-[family-name:var(--font-mono)] text-[10px] font-extrabold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 ${
                              selected && b.available
                                ? 'bg-amber-500 text-zinc-950'
                                : 'bg-zinc-900 text-amber-400'
                            }`}
                          >
                            <Hash className="w-2.5 h-2.5" />
                            {b.code}
                          </span>
                        )}
                      </div>

                      <div>
                        <p
                          className={`text-xs sm:text-sm font-extrabold truncate ${
                            selected && b.available ? 'text-white' : 'text-zinc-900'
                          }`}
                        >
                          {b.name}
                        </p>
                        <p
                          className={`text-[10px] sm:text-xs mt-0.5 truncate ${
                            selected && b.available ? 'text-zinc-300' : 'text-zinc-500'
                          }`}
                        >
                          {b.available ? b.role : 'Sedang Libur'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. TANGGAL & JAM */}
            <div className="grid sm:grid-cols-12 gap-4 sm:gap-5">
              <div className="sm:col-span-5">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-zinc-900 mb-2">
                  <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                    <Calendar className="w-3.5 h-3.5" />
                  </span>
                  <span>3. Tanggal Kedatangan</span>
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value, time: '' }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-7">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-zinc-900 mb-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                  <span>4. Jam Tersedia (WIB)</span>
                </label>
                {activeHolidayNotice ? (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                    <CalendarOff className="w-4 h-4 shrink-0" />
                    <span>{activeHolidayNotice}</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                    {activeTimeSlots.map((slot) => {
                      const full = bookedSlots.includes(slot);
                      const selected = form.time === slot;
                      return (
                        <button
                          type="button"
                          key={slot}
                          disabled={full}
                          onClick={() => setForm((p) => ({ ...p, time: slot }))}
                          className={`py-2.5 rounded-xl font-[family-name:var(--font-mono)] text-xs font-extrabold border transition-colors ${
                            full
                              ? 'bg-rose-50 border-rose-200 text-rose-400 line-through cursor-not-allowed'
                              : selected
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'bg-[#F8F7F4] border-stone-200 text-zinc-800 hover:border-amber-500 hover:bg-white'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 4. DATA PELANGGAN */}
            <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-extrabold text-zinc-800 mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Andi Wijaya"
                  value={form.customerName}
                  onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-zinc-800 mb-1.5">
                  Nomor WhatsApp *
                </label>
                <input
                  type="tel"
                  placeholder="Contoh: 081234567890"
                  value={form.whatsapp}
                  onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold text-zinc-800 mb-1.5">
                  Catatan Model Rambut (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Mid fade tipis samping, bagian atas dirapikan sedikit..."
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 sm:py-4 rounded-2xl bg-zinc-900 hover:bg-amber-600 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <CalendarCheck className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
              <span>
                {submitting
                  ? 'Menyimpan Reservasi...'
                  : `Konfirmasi & Dapatkan E-Ticket (${previewQueueCode})`}
              </span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}