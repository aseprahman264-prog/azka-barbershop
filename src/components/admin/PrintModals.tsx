/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import { formatRupiah, formatQueueNumber } from '@/lib/supabase';
import {
  Printer,
  X,
  Bluetooth,
  Copy,
  Check,
  Receipt,
  Ticket,
  AlertCircle,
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
  status: string;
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

interface PrintModalsProps {
  bookingPrint: Booking | null;
  setBookingPrint: (b: Booking | null) => void;
  trxPrint: Transaction | null;
  setTrxPrint: (t: Transaction | null) => void;
  services: Service[];
  barbers?: Barber[];
}

function padLine(left: string, right: string, width: number): string {
  const cleanLeft = left.replace(/\s+/g, ' ').trim();
  const cleanRight = right.replace(/\s+/g, ' ').trim();
  const spaceCount = width - cleanLeft.length - cleanRight.length;
  if (spaceCount >= 1) {
    return cleanLeft + ' '.repeat(spaceCount) + cleanRight;
  }
  const maxLeft = Math.max(4, width - cleanRight.length - 1);
  return cleanLeft.slice(0, maxLeft) + ' ' + cleanRight;
}

// Konversi /logo.png menjadi raster bitmap ESC/POS (GS v 0) hitam-putih tajam untuk printer Bluetooth EPPOS
async function convertLogoToEscPosRaster(maxWidthPx = 220): Promise<Uint8Array> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/logo.png';

    img.onload = () => {
      const ratio = img.height / img.width;
      const width = Math.floor(maxWidthPx / 8) * 8; // kelipatan 8 bit wajib ESC/POS
      const height = Math.max(8, Math.round(width * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(new Uint8Array(0));

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height).data;
      const bytesPerRow = width / 8;
      const rasterData = new Uint8Array(bytesPerRow * height);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const r = imageData[idx];
          const g = imageData[idx + 1];
          const b = imageData[idx + 2];
          const a = imageData[idx + 3];
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

          // Piksel gelap dianggap titik hitam thermal
          if (a > 128 && luminance < 155) {
            rasterData[y * bytesPerRow + (x >> 3)] |= 0x80 >> (x & 7);
          }
        }
      }

      const xL = bytesPerRow & 0xff;
      const xH = (bytesPerRow >> 8) & 0xff;
      const yL = height & 0xff;
      const yH = (height >> 8) & 0xff;

      const header = new Uint8Array([0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH]);
      const result = new Uint8Array(header.length + rasterData.length);
      result.set(header, 0);
      result.set(rasterData, header.length);
      resolve(result);
    };

    img.onerror = () => resolve(new Uint8Array(0));
  });
}

export default function PrintModals({
  bookingPrint,
  setBookingPrint,
  trxPrint,
  setTrxPrint,
  services,
  barbers = [],
}: PrintModalsProps) {
  const [paperSize, setPaperSize] = useState<'58mm' | '80mm'>('58mm');
  const [btPrinting, setBtPrinting] = useState(false);
  const [btStatus, setBtStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const printableWidth = paperSize === '58mm' ? '48mm' : '72mm';
  const charWidth = paperSize === '58mm' ? 32 : 48;
  const divider = '-'.repeat(charWidth);
  const doubleDivider = '='.repeat(charWidth);

  const buildEscPosText = (): string => {
    const lines: string[] = [];

    if (trxPrint) {
      const subtotal = trxPrint.items.reduce(
        (acc, item) => acc + item.price * item.qty,
        0
      );
      const disc = Number(trxPrint.discount || 0);
      const dateStr = trxPrint.created_at
        ? new Date(trxPrint.created_at).toLocaleString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : new Date().toLocaleString('id-ID');

      lines.push(doubleDivider);
      lines.push(padLine('NO. STRUK', trxPrint.id, charWidth));
      lines.push(padLine('WAKTU', dateStr, charWidth));
      lines.push(padLine('PELANGGAN', trxPrint.customer_name, charWidth));
      lines.push(padLine('KAPSTER', trxPrint.barber_name || '-', charWidth));
      lines.push(padLine('BAYAR VIA', trxPrint.payment_method, charWidth));
      lines.push(divider);

      trxPrint.items.forEach((item) => {
        lines.push(item.name.toUpperCase());
        lines.push(
          padLine(
            `  ${item.qty} x ${formatRupiah(item.price)}`,
            formatRupiah(item.price * item.qty),
            charWidth
          )
        );
      });

      lines.push(divider);
      if (disc > 0) {
        lines.push(padLine('SUBTOTAL', formatRupiah(subtotal), charWidth));
        lines.push(padLine('DISKON', `-${formatRupiah(disc)}`, charWidth));
      }
      lines.push(padLine('TOTAL BAYAR', formatRupiah(trxPrint.total), charWidth));
      lines.push(doubleDivider);
    } else if (bookingPrint) {
      const srv = services.find((s) => s.id === bookingPrint.service_id);
      const brb = barbers.find((b) => b.id === bookingPrint.barber_id);
      const qLabel = formatQueueNumber(bookingPrint.queue_number, brb?.code);

      lines.push(doubleDivider);
      lines.push(padLine('NO. ANTREAN', qLabel, charWidth));
      lines.push(padLine('KODE TIKET', bookingPrint.id, charWidth));
      lines.push(divider);
      lines.push(padLine('PELANGGAN', bookingPrint.customer_name, charWidth));
      lines.push(padLine('KAPSTER', brb?.name || '-', charWidth));
      lines.push(
        padLine(
          'JADWAL',
          `${bookingPrint.booking_date} ${bookingPrint.booking_time}`,
          charWidth
        )
      );
      lines.push(padLine('LAYANAN', srv?.name || '-', charWidth));
      lines.push(
        padLine('EST. TARIF', formatRupiah(srv?.price || 0), charWidth)
      );
      lines.push(doubleDivider);
    }

    return lines.join('\n');
  };

  const handleBrowserPrint = () => {
    setBtStatus(null);
    window.print();
  };

  const handleDirectBluetoothPrint = async () => {
    setBtStatus(null);
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (options: {
          acceptAllDevices?: boolean;
          optionalServices?: string[];
        }) => Promise<{
          gatt?: {
            connect: () => Promise<{
              getPrimaryServices: () => Promise<
                Array<{
                  getCharacteristics: () => Promise<
                    Array<{
                      properties: {
                        write?: boolean;
                        writeWithoutResponse?: boolean;
                      };
                      writeValueWithoutResponse?: (
                        data: BufferSource
                      ) => Promise<void>;
                      writeValue?: (data: BufferSource) => Promise<void>;
                    }>
                  >;
                }>
              >;
            }>;
          };
        }>;
      };
    };

    if (!nav.bluetooth) {
      setBtStatus(
        'Browser ini tidak mendukung Bluetooth langsung. Gunakan tombol "Cetak Struk EPPOS" atau "Salin Teks (RawBT)".'
      );
      return;
    }

    try {
      setBtPrinting(true);
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          '000018f0-0000-1000-8000-00805f9b34fb',
          '49535343-fe7d-4ae5-8fa9-9fafd205e455',
          'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
          '0000ff00-0000-1000-8000-00805f9b34fb',
        ],
      });

      const server = await device.gatt?.connect();
      if (!server) throw new Error('Gagal terhubung ke printer EPPOS.');

      const btServices = await server.getPrimaryServices();
      let writableChar: {
        properties: { write?: boolean; writeWithoutResponse?: boolean };
        writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
        writeValue?: (data: BufferSource) => Promise<void>;
      } | null = null;

      for (const s of btServices) {
        const chars = await s.getCharacteristics();
        for (const c of chars) {
          if (c.properties.writeWithoutResponse || c.properties.write) {
            writableChar = c;
            break;
          }
        }
        if (writableChar) break;
      }

      if (!writableChar) {
        throw new Error('Port tulis Bluetooth EPPOS tidak ditemukan.');
      }

      const encoder = new TextEncoder();
      const ESC = 0x1b;
      const GS = 0x1d;

      const initCmd = new Uint8Array([ESC, 0x40]);
      const alignCenter = new Uint8Array([ESC, 0x61, 0x01]);
      const alignLeft = new Uint8Array([ESC, 0x61, 0x00]);
      const boldOn = new Uint8Array([ESC, 0x45, 0x01]);
      const boldOff = new Uint8Array([ESC, 0x45, 0x00]);
      const feedAndCut = new Uint8Array([ESC, 0x64, 0x04, GS, 0x56, 0x42, 0x00]);

      const logoRaster = await convertLogoToEscPosRaster(
        paperSize === '58mm' ? 200 : 280
      );
      const newline = encoder.encode('\n');
      const headerBytes = encoder.encode('AZKA BARBERSHOP\n');
      const subHeaderBytes = encoder.encode(
        'Jl. Raya Tugubandung\nBuka 08:00 - 20:00 WIB\n'
      );
      const bodyBytes = encoder.encode(buildEscPosText() + '\n');
      const footerBytes = encoder.encode(
        'TERIMA KASIH ATAS KUNJUNGAN ANDA\nPresisi di Setiap Potongan\n'
      );

      const chunks = [
        initCmd,
        alignCenter,
        logoRaster,
        newline,
        boldOn,
        headerBytes,
        boldOff,
        subHeaderBytes,
        alignLeft,
        bodyBytes,
        alignCenter,
        footerBytes,
        feedAndCut,
      ];

      const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
      const fullPayload = new Uint8Array(totalLength);

      let offset = 0;
      chunks.forEach((chunk) => {
        fullPayload.set(chunk, offset);
        offset += chunk.length;
      });

      const CHUNK_SIZE = 100;
      for (let i = 0; i < fullPayload.length; i += CHUNK_SIZE) {
        const slice = fullPayload.slice(i, i + CHUNK_SIZE);
        if (writableChar.writeValueWithoutResponse) {
          await writableChar.writeValueWithoutResponse(slice);
        } else if (writableChar.writeValue) {
          await writableChar.writeValue(slice);
        }
        await new Promise((r) => setTimeout(r, 35));
      }

      setBtStatus('Logo & struk berhasil dicetak ke printer Bluetooth EPPOS!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Koneksi Bluetooth dibatalkan.';
      setBtStatus(`Bluetooth EPPOS: ${msg}`);
    } finally {
      setBtPrinting(false);
    }
  };

  const handleCopyPlainReceipt = () => {
    const fullText = [
      '        AZKA BARBERSHOP',
      '     Jl. Raya Merdeka No. 88',
      '      Buka 10:00 - 21:00 WIB',
      buildEscPosText(),
      ' TERIMA KASIH ATAS KUNJUNGAN ANDA',
    ].join('\n');

    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!bookingPrint && !trxPrint) return null;

  const isTrx = Boolean(trxPrint);
  const closeModal = () => {
    setBtStatus(null);
    setBookingPrint(null);
    setTrxPrint(null);
  };

  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: ${paperSize} auto;
            margin: 0 !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          html,
          body {
            width: ${paperSize} !important;
            max-width: ${paperSize} !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          body * {
            visibility: hidden !important;
          }
          #eppos-thermal-receipt,
          #eppos-thermal-receipt * {
            visibility: visible !important;
          }
          #eppos-thermal-receipt {
            position: absolute !important;
            left: 50% !important;
            top: 0 !important;
            transform: translateX(-50%) !important;
            width: ${printableWidth} !important;
            max-width: ${printableWidth} !important;
            margin: 0 !important;
            padding: 2mm 1mm 6mm 1mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            font-family: 'JetBrains Mono', 'Consolas', 'Courier New', monospace !important;
            font-weight: 700 !important;
            font-size: ${paperSize === '58mm' ? '10px' : '11.5px'} !important;
            line-height: 1.35 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="fixed inset-0 z-50 bg-zinc-950/80 overflow-y-auto flex items-center justify-center p-4">
        <div className="bg-white border border-stone-200 rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl my-auto">
          {/* HEADER MODAL */}
          <div className="flex items-center justify-between border-b border-stone-200 pb-3 no-print">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-9 h-9 rounded-xl text-white flex items-center justify-center ${
                  isTrx ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {isTrx ? <Receipt className="w-5 h-5" /> : <Ticket className="w-5 h-5" />}
              </span>
              <div>
                <h3 className="font-extrabold text-sm text-zinc-900">
                  {isTrx ? 'Preview Struk Thermal EPPOS' : 'Preview Tiket Thermal EPPOS'}
                </h3>
                <p className="text-[11px] font-semibold text-zinc-500">
                  Logo High-Contrast &bull; Area Cetak {printableWidth}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="p-1.5 rounded-lg bg-stone-100 hover:bg-rose-100 text-zinc-500 hover:text-rose-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* PILIHAN LEBAR KERTAS */}
          <div className="flex items-center justify-between bg-[#F8F7F4] border border-stone-200 p-2.5 rounded-2xl no-print">
            <span className="text-xs font-extrabold text-zinc-700 pl-1">
              Ukuran Roll EPPOS:
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setPaperSize('58mm')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                  paperSize === '58mm'
                    ? 'bg-zinc-900 text-amber-400'
                    : 'bg-white text-zinc-600 border border-stone-200'
                }`}
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('80mm')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                  paperSize === '80mm'
                    ? 'bg-zinc-900 text-amber-400'
                    : 'bg-white text-zinc-600 border border-stone-200'
                }`}
              >
                80mm
              </button>
            </div>
          </div>

          {/* PREVIEW & AREA CETAK STRUK THERMAL DENGAN LOGO */}
          <div className="bg-stone-200/70 border border-stone-300 rounded-2xl p-4 flex justify-center overflow-x-auto">
            <div
              id="eppos-thermal-receipt"
              style={{ width: paperSize === '58mm' ? '220px' : '305px' }}
              className="bg-white text-black px-3 py-4 shadow-md font-[family-name:var(--font-mono)] text-[10.5px] font-bold leading-snug"
            >
              {/* LOGO & HEADER TOKO */}
              <div className="text-center pb-2.5 mb-2.5 border-b-2 border-black">
                <div className="flex justify-center mb-1.5">
                  <img
                    src="/logo.png"
                    alt="Logo AZKA Barbershop"
                    className={`${
                      paperSize === '58mm' ? 'h-12' : 'h-14'
                    } w-auto object-contain grayscale contrast-200 brightness-95`}
                  />
                </div>
                <p className="font-black text-sm tracking-[0.14em] leading-none text-black">
                  AZKA BARBERSHOP
                </p>
                <p className="text-[8px] tracking-[0.2em] mt-0.5 font-extrabold text-black">
                  PREMIUM GROOMING STUDIO
                </p>
                <p className="text-[9.5px] font-bold text-black mt-1">
                  Jl. Raya Merdeka No. 88
                </p>
                <p className="text-[9px] font-bold text-black">
                  Buka Setiap Hari: 10:00 - 21:00
                </p>
              </div>

              {/* ISI STRUK KASIR */}
              {trxPrint &&
                (() => {
                  const subtotal = trxPrint.items.reduce(
                    (acc, item) => acc + item.price * item.qty,
                    0
                  );
                  const disc = Number(trxPrint.discount || 0);
                  const dateStr = trxPrint.created_at
                    ? new Date(trxPrint.created_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: '2-digit',
                        year: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : new Date().toLocaleString('id-ID');

                  return (
                    <div className="space-y-2">
                      <div className="text-[9.5px] space-y-0.5 pb-2 border-b border-dashed border-black">
                        <div className="flex justify-between gap-1">
                          <span>NO.NOTA</span>
                          <span className="font-black">{trxPrint.id}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span>TANGGAL</span>
                          <span>{dateStr}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span>CUSTOMER</span>
                          <span className="font-black uppercase truncate max-w-[125px]">
                            {trxPrint.customer_name}
                          </span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span>KAPSTER</span>
                          <span className="uppercase">{trxPrint.barber_name || '-'}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span>METODE</span>
                          <span className="font-black uppercase">
                            {trxPrint.payment_method}
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-between text-[9px] font-black border-b border-black pb-1">
                        <span>LAYANAN / ITEM</span>
                        <span>JUMLAH</span>
                      </div>

                      <div className="space-y-1.5 pb-2 border-b border-dashed border-black">
                        {trxPrint.items.map((item, idx) => (
                          <div key={`${item.id}-${idx}`}>
                            <p className="font-black uppercase text-[10px] leading-tight">
                              {item.name}
                            </p>
                            <div className="flex justify-between text-[9.5px] mt-0.5">
                              <span>
                                {item.qty} x {formatRupiah(item.price)}
                              </span>
                              <span className="font-black">
                                {formatRupiah(item.price * item.qty)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1">
                        {disc > 0 && (
                          <>
                            <div className="flex justify-between text-[9.5px]">
                              <span>SUBTOTAL</span>
                              <span>{formatRupiah(subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-[9.5px]">
                              <span>DISKON</span>
                              <span>-{formatRupiah(disc)}</span>
                            </div>
                          </>
                        )}

                        <div className="bg-black text-white px-2 py-1.5 mt-1 flex justify-between items-center font-black text-xs">
                          <span>TOTAL</span>
                          <span>{formatRupiah(trxPrint.total)}</span>
                        </div>

                        <div className="text-center pt-1">
                          <span className="inline-block border border-black px-2 py-0.5 text-[9px] font-black tracking-widest">
                            *** LUNAS ***
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

              {/* ISI TIKET ANTREAN */}
              {bookingPrint &&
                (() => {
                  const srv = services.find((s) => s.id === bookingPrint.service_id);
                  const brb = barbers.find((b) => b.id === bookingPrint.barber_id);
                  return (
                    <div className="space-y-2">
                      <div className="border-2 border-black text-center py-2 px-1">
                        <p className="text-[9px] font-black tracking-widest">
                          NOMOR ANTREAN
                        </p>
                        <p className="text-3xl font-black tracking-wider my-0.5 leading-none">
                          {formatQueueNumber(bookingPrint.queue_number, brb?.code)}
                        </p>
                        <p className="text-[8.5px] font-bold mt-1">{bookingPrint.id}</p>
                      </div>

                      <div className="text-[9.5px] space-y-1 pb-2 border-b border-dashed border-black">
                        <div className="flex justify-between">
                          <span>NAMA</span>
                          <span className="font-black uppercase">
                            {bookingPrint.customer_name}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>KAPSTER</span>
                          <span className="uppercase">{brb?.name || '-'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>JADWAL</span>
                          <span>
                            {bookingPrint.booking_date} {bookingPrint.booking_time}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>LAYANAN</span>
                          <span className="font-black">{srv?.name || '-'}</span>
                        </div>
                      </div>

                      <div className="bg-black text-white px-2 py-1.5 flex justify-between font-black text-[11px]">
                        <span>EST. TARIF</span>
                        <span>{formatRupiah(srv?.price || 0)}</span>
                      </div>
                    </div>
                  );
                })()}

              {/* FOOTER STRUK */}
              <div className="text-center border-t-2 border-black pt-2 mt-2.5 space-y-0.5 text-[9px]">
                <p className="font-black">TERIMA KASIH ATAS KUNJUNGAN ANDA</p>
                <p>Presisi di Setiap Potongan</p>
                <p className="tracking-widest pt-1">================================</p>
              </div>
            </div>
          </div>

          {btStatus && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold flex items-start gap-2 no-print">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{btStatus}</span>
            </div>
          )}

          {/* TOMBOL AKSI CETAK */}
          <div className="space-y-2 no-print">
            <button
              type="button"
              onClick={handleBrowserPrint}
              className="w-full py-3.5 rounded-xl bg-zinc-900 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Cetak Struk EPPOS ({paperSize})</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={btPrinting}
                onClick={handleDirectBluetoothPrint}
                className="py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Bluetooth className="w-4 h-4" />
                <span>{btPrinting ? 'Menghubungkan...' : 'Direct Bluetooth'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyPlainReceipt}
                className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tersalin (RawBT)</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Salin Teks Struk</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}