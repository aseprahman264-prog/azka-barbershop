/* eslint-disable @next/next/no-img-element */
'use client';

import React from 'react';
import {
  Crown,
  Ticket,
  Calendar,
  Sparkles,
  ArrowRight,
  Gem,
  BadgeCheck,
  Radio,
  Scissors,
  Clock,
  CheckCircle2,
  XCircle,
  Award,
  Camera,
} from 'lucide-react';

interface NavbarHeroProps {
  storeStatus: {
    is_open: boolean;
    open_hours: string;
    closed_message: string;
  };
  onOpenCheckTicket: () => void;
}

export default function NavbarHero({ storeStatus, onOpenCheckTicket }: NavbarHeroProps) {
  return (
    <>
      {/* NAVBAR (SOLID LUXURY — DESKTOP & MOBILE MENU LENGKAP) */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2">
          <a href="#top" className="flex items-center gap-2.5 sm:gap-3 no-underline">
            <img
              src="/logo.png"
              alt="Logo AZKA Barbershop"
              className="h-10 sm:h-12 w-auto object-contain"
            />
            <div className="border-l border-stone-200 pl-2.5 sm:pl-3">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-sm sm:text-base text-zinc-900 leading-none">
                  AZKA
                </span>
                <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-md bg-amber-100 text-amber-700 inline-flex items-center justify-center">
                  <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </span>
              </div>
              <span className="text-[9px] sm:text-[10px] tracking-[0.22em] text-amber-800 font-extrabold block mt-0.5">
                BARBERSHOP
              </span>
            </div>
          </a>

          {/* NAV DESKTOP */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-extrabold text-zinc-700">
            <a
              href="#antrean"
              className="hover:text-amber-700 transition-colors inline-flex items-center gap-1.5 no-underline"
            >
              <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 inline-flex items-center justify-center">
                <Radio className="w-3 h-3" />
              </span>
              <span>Antrean Live</span>
            </a>
            <a
              href="#pricelist"
              className="hover:text-amber-700 transition-colors inline-flex items-center gap-1.5 no-underline"
            >
              <span className="w-5 h-5 rounded-md bg-violet-100 text-violet-700 inline-flex items-center justify-center">
                <Scissors className="w-3 h-3" />
              </span>
              <span>Price List</span>
            </a>
            <a
              href="#kapster"
              className="hover:text-amber-700 transition-colors inline-flex items-center gap-1.5 no-underline"
            >
              <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-700 inline-flex items-center justify-center">
                <Award className="w-3 h-3" />
              </span>
              <span>Kapster &amp; Rating</span>
            </a>
            <a
              href="#galeri"
              className="hover:text-amber-700 transition-colors inline-flex items-center gap-1.5 no-underline"
            >
              <span className="w-5 h-5 rounded-md bg-rose-100 text-rose-700 inline-flex items-center justify-center">
                <Camera className="w-3 h-3" />
              </span>
              <span>Galeri</span>
            </a>
          </nav>

          {/* AKSI KANAN */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenCheckTicket}
              className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <Ticket className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">Cek E-Ticket</span>
              <span className="sm:hidden">Tiket</span>
            </button>
            <a
              href="#booking"
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors no-underline"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Booking</span>
            </a>
          </div>
        </div>

        {/* NAV KHUSUS HP (4 MENU SEJAJAR RAPI DI BAWAH HEADER) */}
        <nav className="md:hidden grid grid-cols-4 border-t border-stone-200 bg-[#F8F7F4]">
          <a
            href="#antrean"
            className="py-2 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold text-zinc-700 hover:bg-white hover:text-emerald-700 transition-colors no-underline border-r border-stone-200/70"
          >
            <span className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center">
              <Radio className="w-3 h-3" />
            </span>
            <span className="truncate max-w-full">Antrean Live</span>
          </a>

          <a
            href="#pricelist"
            className="py-2 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold text-zinc-700 hover:bg-white hover:text-violet-700 transition-colors no-underline border-r border-stone-200/70"
          >
            <span className="w-5 h-5 rounded-md bg-violet-600 text-white flex items-center justify-center">
              <Scissors className="w-3 h-3" />
            </span>
            <span className="truncate max-w-full">Price List</span>
          </a>

          <a
            href="#kapster"
            className="py-2 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold text-zinc-700 hover:bg-white hover:text-amber-700 transition-colors no-underline border-r border-stone-200/70"
          >
            <span className="w-5 h-5 rounded-md bg-amber-600 text-white flex items-center justify-center">
              <Award className="w-3 h-3" />
            </span>
            <span className="truncate max-w-full">Kapster &amp; Rating</span>
          </a>

          <a
            href="#galeri"
            className="py-2 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold text-zinc-700 hover:bg-white hover:text-rose-700 transition-colors no-underline"
          >
            <span className="w-5 h-5 rounded-md bg-rose-600 text-white flex items-center justify-center">
              <Camera className="w-3 h-3" />
            </span>
            <span className="truncate max-w-full">Galeri</span>
          </a>
        </nav>
      </header>

      {/* HERO SECTION (100% SOLID LUXURY) */}
      <section id="top" className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-10 sm:py-16 lg:py-20 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              {storeStatus.is_open ? (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] sm:text-xs font-extrabold shadow-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                  <span>
                    TOKO BUKA •{' '}
                    <span className="font-[family-name:var(--font-mono)]">
                      {storeStatus.open_hours}
                    </span>
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] sm:text-xs font-extrabold shadow-xs">
                  <XCircle className="w-3.5 h-3.5 text-rose-200" />
                  <span>
                    TOKO TUTUP • Buka{' '}
                    <span className="font-[family-name:var(--font-mono)]">
                      {storeStatus.open_hours}
                    </span>
                  </span>
                </div>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-zinc-900 leading-[1.12]">
              Presisi di Setiap Potongan,{' '}
              <span className="text-amber-600">Gaya Tanpa Kompromi.</span>
            </h1>

            <p className="text-zinc-600 text-sm sm:text-base max-w-2xl leading-relaxed">
              Pengalaman pangkas rambut modern &amp; berkelas di{' '}
              <strong className="text-zinc-900">AZKA BARBERSHOP</strong>. Ditangani kapster
              berpengalaman dengan peralatan steril dan sistem nomor antrean online real-time.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <a
                href="#booking"
                className="bg-zinc-900 hover:bg-amber-600 text-white font-extrabold px-4 sm:px-7 py-3.5 rounded-2xl transition-colors inline-flex items-center justify-center gap-2 text-xs sm:text-sm shadow-sm no-underline"
              >
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Reservasi Jadwal</span>
                <ArrowRight className="w-4 h-4 hidden sm:inline" />
              </a>
              <a
                href="#pricelist"
                className="bg-[#F8F7F4] hover:bg-amber-50 text-zinc-900 border border-stone-300 hover:border-amber-500 font-extrabold px-4 sm:px-6 py-3.5 rounded-2xl transition-colors inline-flex items-center justify-center gap-2 text-xs sm:text-sm no-underline"
              >
                <Scissors className="w-4 h-4 text-violet-600 shrink-0" />
                <span>Lihat Price List</span>
              </a>
            </div>
          </div>

          {/* KARTU SIGNATURE VIP (SOLID DARK LUXURY + ICON WARNA-WARNI) */}
          <div className="lg:col-span-5">
            <div className="bg-zinc-900 text-white border border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-amber-400 font-extrabold">
                    <Gem className="w-3.5 h-3.5" />
                    <span>Signature Experience</span>
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-white mt-1">
                    Azka Royal Grooming
                  </h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-600 flex items-center justify-center text-white shadow-sm shrink-0">
                  <Crown className="w-6 h-6" />
                </div>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between items-center p-3 rounded-xl bg-zinc-800/80 border border-zinc-700/70">
                  <span className="text-zinc-100 font-bold flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                      <BadgeCheck className="w-3.5 h-3.5" />
                    </span>
                    <span>Konsultasi Bentuk Wajah</span>
                  </span>
                  <span className="text-amber-400 bg-zinc-950 px-2 py-0.5 rounded-md font-[family-name:var(--font-mono)] font-extrabold text-[11px]">
                    VIP
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 rounded-xl bg-zinc-800/80 border border-zinc-700/70">
                  <span className="text-zinc-100 font-bold flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <BadgeCheck className="w-3.5 h-3.5" />
                    </span>
                    <span>Hot Towel &amp; Hair Wash</span>
                  </span>
                  <span className="text-amber-400 bg-zinc-950 px-2 py-0.5 rounded-md font-[family-name:var(--font-mono)] font-extrabold text-[11px]">
                    VIP
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 rounded-xl bg-zinc-800/80 border border-zinc-700/70">
                  <span className="text-zinc-100 font-bold flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0">
                      <BadgeCheck className="w-3.5 h-3.5" />
                    </span>
                    <span>Tonic Massage &amp; Styling</span>
                  </span>
                  <span className="text-amber-400 bg-zinc-950 px-2 py-0.5 rounded-md font-[family-name:var(--font-mono)] font-extrabold text-[11px]">
                    VIP
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] text-zinc-400 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" />
                    <span>Tarif mulai dari</span>
                  </p>
                  <p className="font-[family-name:var(--font-mono)] text-xl sm:text-2xl font-extrabold text-amber-400">
                    Rp 15.000
                  </p>
                </div>

                <a
                  href="#booking"
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors no-underline"
                >
                  <span>Ambil Antrean</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}