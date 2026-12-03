/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useMemo } from 'react';
import { formatRupiah } from '@/lib/supabase';
import { Gem, Crown, Scissors, Clock, ArrowRight } from 'lucide-react';

interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  description?: string;
  popular?: boolean;
  image_url?: string | null;
}

interface PriceListSectionProps {
  services: Service[];
  loading: boolean;
  onSelectService: (serviceId: string) => void;
}

const CATEGORY_BADGE_STYLES: Record<string, string> = {
  Haircut: 'bg-sky-600 text-white',
  Coloring: 'bg-violet-600 text-white',
  Treatment: 'bg-emerald-600 text-white',
};

export default function PriceListSection({
  services,
  loading,
  onSelectService,
}: PriceListSectionProps) {
  const [serviceCategory, setServiceCategory] = useState('Semua');

  const categories = useMemo(() => {
    const uniqueCats = Array.from(
      new Set(services.filter((s) => s.category).map((s) => s.category.trim()))
    );
    return ['Semua', ...(uniqueCats.length > 0 ? uniqueCats : ['Haircut', 'Coloring', 'Treatment'])];
  }, [services]);

  const filteredServices = useMemo(() => {
    if (serviceCategory === 'Semua') return services;
    return services.filter(
      (s) => (s.category || '').trim().toLowerCase() === serviceCategory.toLowerCase()
    );
  }, [services, serviceCategory]);

  return (
    <section id="pricelist" className="max-w-7xl mx-auto px-3.5 sm:px-6 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Scissors className="w-5 h-5" />
          </span>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em]">
              <Gem className="w-3 h-3 text-amber-700" />
              <span>Menu &amp; Tarif Resmi</span>
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight mt-1">
              Layanan &amp; Price List
            </h2>
          </div>
        </div>

        {/* FILTER KATEGORI SEJAJAR DI HP */}
        <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
          {categories.map((cat) => {
            const isActive = serviceCategory === cat;
            return (
              <button
                type="button"
                key={cat}
                onClick={() => setServiceCategory(cat)}
                className={`px-2 py-2 sm:px-4 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold border transition-colors truncate ${
                  isActive
                    ? 'bg-zinc-900 border-zinc-900 text-amber-400'
                    : 'bg-white text-zinc-700 border-stone-200 hover:border-amber-500'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <p className="text-zinc-500 text-sm">Memuat daftar layanan...</p>
      ) : filteredServices.length === 0 ? (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-semibold text-amber-900">
          Data layanan untuk kategori ini masih kosong.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredServices.map((srv) => {
            const badgeColor =
              CATEGORY_BADGE_STYLES[srv.category] || 'bg-amber-600 text-white';

            return (
              <div
                key={srv.id}
                className="bg-white border border-stone-200 hover:border-amber-500 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs transition-colors"
              >
                <div>
                  {srv.image_url && (
                    <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#F8F7F4] border-b border-stone-100">
                      <img
                        src={srv.image_url}
                        alt={srv.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-4 sm:p-6 pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] sm:text-[11px] font-extrabold px-2.5 py-1 rounded-lg ${badgeColor}`}
                      >
                        {srv.category}
                      </span>
                      {srv.popular && (
                        <span className="text-[10px] sm:text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                          <Crown className="w-3 h-3 text-amber-600" />
                          <span>Favorit</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 mt-3">
                      {srv.name}
                    </h3>
                    <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                      {srv.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 sm:p-6 pt-3.5 mt-4 border-t border-stone-100 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-[family-name:var(--font-mono)] text-lg sm:text-xl font-extrabold text-emerald-700">
                      {formatRupiah(srv.price)}
                    </p>
                    <p className="text-[11px] font-semibold text-zinc-500 inline-flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-sky-600" />
                      <span>{srv.duration} menit</span>
                    </p>
                  </div>

                  <a
                    href="#booking"
                    onClick={() => onSelectService(srv.id)}
                    className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors no-underline"
                  >
                    <span>Pilih</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}