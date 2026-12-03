/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Award,
  Star,
  Sparkles,
  Hash,
  CheckCircle2,
  XCircle,
  MessageSquareQuote,
  Scissors,
  Radio,
  Crown,
  Camera,
} from 'lucide-react';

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

interface BarberReview {
  id: string;
  barber_id: string;
  customer_name: string;
  rating: number;
  comment?: string;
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

interface BarbersGallerySectionProps {
  barbers: Barber[];
  reviews: BarberReview[];
  gallery: GalleryItem[];
  onOpenRateModal?: (barberId?: string) => void;
}

const BARBER_ACCENT_COLORS = [
  {
    avatarBg: 'bg-amber-600 text-white border-amber-400',
    badgeBg: 'bg-amber-100 text-amber-800',
    iconBox: 'bg-amber-600 text-white',
  },
  {
    avatarBg: 'bg-sky-600 text-white border-sky-400',
    badgeBg: 'bg-sky-100 text-sky-800',
    iconBox: 'bg-sky-600 text-white',
  },
  {
    avatarBg: 'bg-violet-600 text-white border-violet-400',
    badgeBg: 'bg-violet-100 text-violet-800',
    iconBox: 'bg-violet-600 text-white',
  },
];

export default function BarbersGallerySection({
  barbers,
  reviews,
  gallery,
}: BarbersGallerySectionProps) {
  const [liveReviews, setLiveReviews] = useState<BarberReview[]>(reviews);

  useEffect(() => {
    setLiveReviews(reviews);
  }, [reviews]);

  useEffect(() => {
    const channel = supabase
      .channel('realtime-barber-reviews')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'barber_reviews' },
        async () => {
          const { data } = await supabase
            .from('barber_reviews')
            .select('*')
            .order('created_at', { ascending: false });
          if (data) setLiveReviews(data as BarberReview[]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getBarberRatingStats = (barber: Barber) => {
    const barberRevs = liveReviews.filter((r) => r.barber_id === barber.id);
    if (barberRevs.length === 0) {
      return { avg: 'Baru', count: 0 };
    }
    const sum = barberRevs.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return {
      avg: (sum / barberRevs.length).toFixed(1),
      count: barberRevs.length,
    };
  };

  return (
    <>
      {/* KAPSTER & RATING REAL-TIME (SOLID LUXURY + ICON WARNA-WARNI) */}
      <section
        id="kapster"
        className="bg-white border-y border-stone-200 py-12 sm:py-16"
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-2xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                <Crown className="w-5 h-5" />
              </span>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em]">
                  <Award className="w-3 h-3 text-amber-700" />
                  <span>Master &amp; Stylist</span>
                </div>
                <h2 className="text-xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight mt-1">
                  Tim Kapster &amp; Rating Pelanggan
                </h2>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold self-start shadow-xs">
              <Radio className="w-4 h-4 text-emerald-200" />
              <span>Rating Real-Time Pelanggan Terverifikasi</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
            {barbers.map((b, idx) => {
              const stats = getBarberRatingStats(b);
              const accent = BARBER_ACCENT_COLORS[idx % BARBER_ACCENT_COLORS.length];

              return (
                <div
                  key={b.id}
                  className="bg-[#F8F7F4] border border-stone-200 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-14 h-14 rounded-2xl border-2 font-extrabold text-lg flex items-center justify-center shrink-0 relative shadow-xs ${accent.avatarBg}`}
                      >
                        {b.initials}
                        {b.code && (
                          <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-zinc-900 text-amber-400 font-[family-name:var(--font-mono)] text-[10px] font-extrabold inline-flex items-center gap-0.5">
                            <Hash className="w-2.5 h-2.5" />
                            {b.code}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-base sm:text-lg text-zinc-900 truncate">
                            {b.name}
                          </h3>
                          <span className="text-xs font-[family-name:var(--font-mono)] font-extrabold text-white bg-amber-600 px-2 py-0.5 rounded-lg inline-flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-200 text-amber-200" />
                            <span>{stats.avg}</span>
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-zinc-700 mt-0.5">
                          {b.role}
                        </p>
                        <p className="text-[11px] font-semibold text-zinc-500 mt-0.5">
                          {b.experience} • {stats.count} ulasan
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-zinc-700 bg-white p-3.5 rounded-xl border border-stone-200 leading-relaxed flex items-start gap-2.5">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${accent.iconBox}`}
                      >
                        <Scissors className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <strong className="text-zinc-900">Spesialisasi:</strong>{' '}
                        {b.specialty}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 ${
                        b.available
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {b.available ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Siap Melayani</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Sedang Libur</span>
                        </>
                      )}
                    </span>

                    <span className="text-[11px] font-[family-name:var(--font-mono)] font-bold text-zinc-600">
                      {stats.count > 0 ? `${stats.count}x dinilai` : 'Belum ada ulasan'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ULASAN TERBARU PELANGGAN */}
          {liveReviews.length > 0 && (
            <div className="bg-[#F8F7F4] border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                  <MessageSquareQuote className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-900">
                    Ulasan Pelanggan Terbaru
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Testimoni asli dari pelanggan setelah selesai potong rambut
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {liveReviews.slice(0, 3).map((r) => {
                  const brb = barbers.find((b) => b.id === r.barber_id);
                  const starCount = Math.max(1, Math.min(5, Number(r.rating || 5)));

                  return (
                    <div
                      key={r.id}
                      className="p-4 rounded-xl bg-white border border-stone-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-xs text-zinc-900 truncate">
                          {r.customer_name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                          {Array.from({ length: starCount }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="w-3 h-3 fill-amber-500 text-amber-500"
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] font-bold text-amber-800">
                        Kapster: {brb?.name || '-'}
                      </p>
                      {r.comment && (
                        <p className="text-xs text-zinc-600 italic leading-relaxed">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* GALERI (SOLID LUXURY + ICON WARNA-WARNI) */}
      <section id="galeri" className="max-w-7xl mx-auto px-3.5 sm:px-6 py-12 sm:py-16">
        <div className="mb-6 sm:mb-8 flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Camera className="w-5 h-5" />
          </span>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em]">
              <Sparkles className="w-3 h-3 text-rose-600" />
              <span>Portofolio &amp; Studio</span>
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight mt-1">
              Galeri &amp; Dokumentasi
            </h2>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {gallery.map((g) => (
            <div
              key={g.id}
              className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
            >
              {g.image_url ? (
                <img
                  src={g.image_url}
                  alt={g.title}
                  className="w-full h-56 object-cover border-b border-stone-100"
                />
              ) : (
                <div className="w-full h-44 bg-[#F8F7F4] border-b border-stone-200 flex flex-col items-center justify-center gap-2">
                  <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
                    <Scissors className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-zinc-500">
                    Dokumentasi Gaya Rambut
                  </span>
                </div>
              )}

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold">
                    #{g.tag}
                  </span>
                  <span className="text-xs font-bold text-zinc-600 bg-[#F8F7F4] border border-stone-200 px-2.5 py-0.5 rounded-lg truncate">
                    by {g.barber_name || g.barber}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-base text-zinc-900">{g.title}</h3>
                  <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                    {g.description || g.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}