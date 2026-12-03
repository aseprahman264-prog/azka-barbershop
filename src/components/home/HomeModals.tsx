'use client';

import React, { useState } from 'react';
import { supabase, formatRupiah, formatQueueNumber } from '@/lib/supabase';
import {
  CheckCircle2,
  X,
  Download,
  MessageCircle,
  Star,
  Search,
  Clock,
  Scissors,
  Hash,
  Crown,
  Radio,
  BadgeCheck,
} from 'lucide-react';

interface Service {
  id: string;
  name: string;
  price: number;
}

interface Barber {
  id: string;
  name: string;
  role: string;
  initials: string;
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
  status: string;
}

interface HomeModalsProps {
  services: Service[];
  barbers: Barber[];
  bookings: Booking[];
  lockedBooking: Booking | null;
  onSelectTicketFromSearch: (booking: Booking) => void;
  onReviewCompleted: (bookingId: string) => void;
  onCloseLockedModal: () => void;
  checkOpen: boolean;
  setCheckOpen: (v: boolean) => void;
}

export default function HomeModals({
  services,
  barbers,
  bookings,
  lockedBooking,
  onSelectTicketFromSearch,
  onReviewCompleted,
  onCloseLockedModal,
  checkOpen,
  setCheckOpen,
}: HomeModalsProps) {
  const [checkQuery, setCheckQuery] = useState('');
  const [checkError, setCheckError] = useState('');

  // State form penilaian otomatis saat booking selesai
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const handleSearchReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    const q = checkQuery.trim().toLowerCase();
    const found = bookings.find(
      (b) =>
        b.id.toLowerCase() === q ||
        b.whatsapp.replace(/\s+/g, '') === q.replace(/\s+/g, '')
    );
    if (!found) {
      setCheckError('E-Ticket tidak ditemukan. Cek kode booking atau nomor WA Anda.');
      return;
    }
    setCheckError('');
    setCheckOpen(false);
    onSelectTicketFromSearch(found);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockedBooking) return;
    setSubmittingReview(true);
    setReviewError('');

    const { error } = await supabase.from('barber_reviews').insert({
      barber_id: lockedBooking.barber_id,
      customer_name: lockedBooking.customer_name,
      rating,
      comment: comment.trim() || 'Pelayanan sangat memuaskan & potongan rapi!',
    });

    if (error) {
      setSubmittingReview(false);
      setReviewError('Gagal menyimpan penilaian: ' + error.message);
      return;
    }

    // Update rata-rata rating di tabel barbers
    const { data: allRevs } = await supabase
      .from('barber_reviews')
      .select('rating')
      .eq('barber_id', lockedBooking.barber_id);

    if (allRevs && allRevs.length > 0) {
      const avg =
        allRevs.reduce((acc, r) => acc + Number(r.rating || 0), 0) / allRevs.length;
      await supabase
        .from('barbers')
        .update({ rating: Number(avg.toFixed(1)) })
        .eq('id', lockedBooking.barber_id);
    }

    setSubmittingReview(false);
    setRating(5);
    setComment('');
    onReviewCompleted(lockedBooking.id);
  };

  const downloadETicketPNG = (b: Booking) => {
    const srv = services.find((s) => s.id === b.service_id);
    const brb = barbers.find((x) => x.id === b.barber_id);
    const queueLabel = formatQueueNumber(b.queue_number, brb?.code);

    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 1040;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F8F7F4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, canvas.width, 210);

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AZKA BARBERSHOP', canvas.width / 2, 85);

    ctx.fillStyle = '#E4E4E7';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('E-TICKET RESERVASI & NOMOR ANTREAN', canvas.width / 2, 130);

    ctx.fillStyle = '#FDE68A';
    ctx.font = '18px sans-serif';
    ctx.fillText('Jl. Raya Merdeka No. 88 • Buka 10:00 – 21:00 WIB', canvas.width / 2, 168);

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(60, 245, 640, 195, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('NOMOR ANTREAN ANDA', canvas.width / 2, 295);

    ctx.fillStyle = '#18181B';
    ctx.font = 'bold 84px monospace';
    ctx.fillText(queueLabel, canvas.width / 2, 385);

    ctx.fillStyle = '#78350F';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`KODE: ${b.id}`, canvas.width / 2, 422);

    const rows = [
      ['Nama Pelanggan', b.customer_name],
      ['No. WhatsApp', b.whatsapp],
      ['Kapster Pilihan', brb?.name || '-'],
      ['Tanggal & Jam', `${b.booking_date} • ${b.booking_time} WIB`],
      ['Layanan', srv?.name || '-'],
      ['Estimasi Tarif', formatRupiah(srv?.price || 0)],
    ];

    let y = 510;
    rows.forEach(([label, val]) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#71717A';
      ctx.font = '600 22px sans-serif';
      ctx.fillText(label, 65, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText(String(val), 695, y);

      ctx.strokeStyle = '#E7E5E4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(65, y + 22);
      ctx.lineTo(695, y + 22);
      ctx.stroke();

      y += 66;
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#059669';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tunjukkan E-Ticket ini saat tiba di lokasi', canvas.width / 2, 945);

    ctx.fillStyle = '#71717A';
    ctx.font = '18px sans-serif';
    ctx.fillText('Mohon hadir 10 menit sebelum jadwal potong rambut Anda.', canvas.width / 2, 982);

    const link = document.createElement('a');
    link.download = `E-Ticket-AZKA-${b.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const shareWhatsApp = (b: Booking) => {
    const srv = services.find((s) => s.id === b.service_id);
    const brb = barbers.find((x) => x.id === b.barber_id);
    const queueLabel = formatQueueNumber(b.queue_number, brb?.code);
    const text = `*E-TICKET BOOKING - AZKA BARBERSHOP*\nNo. Antrean: *${queueLabel}*\nKode: *${b.id}*\nNama: ${b.customer_name}\nLayanan: ${srv?.name || '-'}\nKapster: ${brb?.name || '-'}\nJadwal: ${b.booking_date} (${b.booking_time} WIB)`;
    const phone = b.whatsapp.replace(/^0/, '62').replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <>
      {/* LAYAR TERTAHAN PENUH: E-TICKET AKTIF -> OTOMATIS SWITCHING KE FORM RATING */}
      {lockedBooking &&
        (() => {
          const srv = services.find((s) => s.id === lockedBooking.service_id);
          const brb = barbers.find((b) => b.id === lockedBooking.barber_id);
          const isFinished = lockedBooking.status === 'Selesai';
          const isAlreadyReviewed =
            typeof window !== 'undefined' &&
            localStorage.getItem(`azka_reviewed_${lockedBooking.id}`) === 'true';

          return (
            <div className="fixed inset-0 z-50 bg-zinc-950/90 overflow-y-auto flex items-center justify-center p-4">
              <div className="bg-white border border-stone-200 rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl my-auto">
                {/* HEADER INDIKATOR TAHAP */}
                <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-zinc-900 text-amber-400 flex items-center justify-center">
                      <Crown className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-zinc-900 leading-none">
                        AZKA BARBERSHOP
                      </p>
                      <p className="text-[10px] font-bold text-zinc-500 mt-1">
                        {isAlreadyReviewed
                          ? 'Riwayat E-Ticket & Ulasan'
                          : isFinished
                          ? 'Tahap 2 dari 2 • Penilaian Kapster'
                          : 'Tahap 1 dari 2 • E-Ticket & Antrean Live'}
                      </p>
                    </div>
                  </div>

                  {isAlreadyReviewed ? (
                    <button
                      type="button"
                      onClick={onCloseLockedModal}
                      className="p-1.5 rounded-lg bg-stone-100 hover:bg-rose-100 text-zinc-500 hover:text-rose-700 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 ${
                        isFinished
                          ? 'bg-emerald-600 text-white'
                          : lockedBooking.status === 'Dikonfirmasi'
                          ? 'bg-sky-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {isFinished ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Selesai</span>
                        </>
                      ) : lockedBooking.status === 'Dikonfirmasi' ? (
                        <>
                          <BadgeCheck className="w-3.5 h-3.5" />
                          <span>Dikonfirmasi</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>Menunggu</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                {/* KONDISI 1: BELUM SELESAI ATAU SUDAH PERNAH DINILAI -> TAMPILKAN E-TICKET */}
                {!isFinished || isAlreadyReviewed ? (
                  <>
                    <div className="bg-[#F8F7F4] text-zinc-900 rounded-2xl p-4 font-[family-name:var(--font-mono)] text-xs space-y-3 border border-stone-300">
                      <div className="grid grid-cols-2 bg-white p-3 rounded-xl text-center border border-stone-200">
                        <div className="border-r border-dashed border-stone-300">
                          <p className="text-[10px] text-zinc-500 font-bold">NO. ANTREAN</p>
                          <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-0.5">
                            {formatQueueNumber(lockedBooking.queue_number, brb?.code)}
                          </p>
                        </div>
                        <div className="flex flex-col justify-center px-1">
                          <p className="text-[10px] text-zinc-500 font-bold">KODE BOOKING</p>
                          <p className="text-[11px] font-extrabold mt-1 text-zinc-900 break-all">
                            {lockedBooking.id}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Pelanggan:</span>
                          <b>{lockedBooking.customer_name}</b>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Kapster:</span>
                          <b>{brb?.name || '-'}</b>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Jadwal:</span>
                          <b>
                            {lockedBooking.booking_date} • {lockedBooking.booking_time} WIB
                          </b>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Layanan:</span>
                          <b>{srv?.name || '-'}</b>
                        </div>
                        <div className="flex justify-between border-t border-dashed border-stone-300 pt-2 text-xs">
                          <span className="font-bold">Estimasi Tarif:</span>
                          <b className="text-emerald-700">{formatRupiah(srv?.price || 0)}</b>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => downloadETicketPNG(lockedBooking)}
                        className="py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download Tiket</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => shareWhatsApp(lockedBooking)}
                        className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Simpan ke WA</span>
                      </button>
                    </div>

                    {isAlreadyReviewed ? (
                      <div className="space-y-2.5">
                        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                          <div>
                            <p className="font-extrabold">Penilaian Sudah Terkirim</p>
                            <p className="text-[11px] text-emerald-800">
                              Setiap kode booking hanya dapat memberikan 1x penilaian kapster.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={onCloseLockedModal}
                          className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white font-extrabold text-xs transition-colors"
                        >
                          Kembali ke Halaman Utama
                        </button>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-2xl bg-zinc-900 text-white text-xs space-y-1">
                        <div className="flex items-center gap-2 font-extrabold text-amber-400">
                          <Radio className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
                          <span>Menunggu Sesi Potong Rambut Selesai</span>
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-relaxed">
                          Halaman ini tetap aktif. Begitu kasir menyelesaikan layanan Anda, layar
                          akan <b>otomatis beralih ke form penilaian kapster</b>.
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  /* KONDISI 2: BARU SELESAI & BELUM PERNAH DINILAI -> OTOMATIS SWITCHING KE PENILAIAN */
                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <Scissors className="w-5 h-5" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-emerald-950">
                          Sesi Cukur Anda Telah Selesai!
                        </p>
                        <p className="text-[11px] text-emerald-800 mt-0.5">
                          Beri penilaian untuk <b>{brb?.name || 'Kapster'}</b> untuk kembali ke
                          halaman utama.
                        </p>
                      </div>
                    </div>

                    {/* KARTU KAPSTER */}
                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-900 text-white">
                      <div className="w-12 h-12 rounded-xl bg-amber-600 text-white font-extrabold text-base flex items-center justify-center shrink-0 relative">
                        {brb?.initials || 'AZ'}
                        {brb?.code && (
                          <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded bg-white text-zinc-900 font-[family-name:var(--font-mono)] text-[9px] font-extrabold inline-flex items-center">
                            <Hash className="w-2.5 h-2.5" />
                            {brb.code}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Kapster yang Melayani
                        </p>
                        <p className="font-extrabold text-sm">{brb?.name || '-'}</p>
                        <p className="text-[11px] text-zinc-400">{brb?.role || 'Barber'}</p>
                      </div>
                    </div>

                    {/* INPUT BINTANG */}
                    <div>
                      <label className="block text-xs font-extrabold text-zinc-800 mb-1.5 text-center">
                        Pilih Bintang Kepuasan Anda
                      </label>
                      <div className="flex items-center justify-center gap-2 bg-[#F8F7F4] border border-stone-200 p-3 rounded-2xl">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setRating(star)}
                            className="p-1 transition-transform hover:scale-110"
                          >
                            <Star
                              className={`w-8 h-8 ${
                                star <= rating
                                  ? 'fill-amber-500 text-amber-500'
                                  : 'text-stone-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* INPUT ULASAN */}
                    <div>
                      <label className="block text-xs font-extrabold text-zinc-800 mb-1">
                        Ulasan Singkat (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Potongan rapi, fade halus, pelayanan ramah..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
                      />
                    </div>

                    {reviewError && (
                      <p className="text-xs text-rose-600 font-bold">{reviewError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition-colors shadow-sm"
                    >
                      {submittingReview
                        ? 'Menyimpan Penilaian...'
                        : 'Kirim Penilaian & Kembali ke Beranda'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          );
        })()}

      {/* MODAL CEK E-TICKET */}
      {checkOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-950/75 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-zinc-900">
                Cek E-Ticket &amp; Status Antrean
              </h3>
              <button
                type="button"
                onClick={() => setCheckOpen(false)}
                className="p-1.5 rounded-lg bg-stone-100 hover:bg-rose-100 text-zinc-500 hover:text-rose-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSearchReceipt} className="space-y-3">
              <input
                type="text"
                placeholder="Kode Booking atau No. WhatsApp..."
                value={checkQuery}
                onChange={(e) => setCheckQuery(e.target.value)}
                className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
              {checkError && <p className="text-xs text-rose-600 font-semibold">{checkError}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Search className="w-4 h-4 text-amber-400" />
                <span>Buka E-Ticket Saya</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}