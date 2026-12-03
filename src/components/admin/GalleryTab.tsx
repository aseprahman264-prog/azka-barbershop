/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Upload,
  Trash2,
  Pencil,
  X,
  Image as ImageIcon,
  Camera,
  UserCheck,
  Tag,
  Link as LinkIcon,
  Images,
  Sparkles,
} from 'lucide-react';

interface Barber {
  id: string;
  name: string;
}

interface GalleryItem {
  id: string;
  title: string;
  tag: string;
  barber_name?: string;
  description?: string;
  image_url: string;
}

interface GalleryTabProps {
  barbers: Barber[];
  gallery: GalleryItem[];
  notify: (msg: string) => void;
  fetchAll: () => void;
}

const TAG_BADGE_STYLES: Record<string, string> = {
  Haircut: 'bg-amber-600 text-white',
  Fade: 'bg-zinc-900 text-amber-400',
  Coloring: 'bg-violet-600 text-white',
  Treatment: 'bg-emerald-600 text-white',
  Studio: 'bg-sky-600 text-white',
};

export default function GalleryTab({
  barbers,
  gallery,
  notify,
  fetchAll,
}: GalleryTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newPhoto, setNewPhoto] = useState({
    title: '',
    tag: 'Haircut',
    barber_name: barbers[0]?.name || 'Bang Azka',
    description: '',
    image_url: '',
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setNewPhoto({
      title: '',
      tag: 'Haircut',
      barber_name: barbers[0]?.name || 'Bang Azka',
      description: '',
      image_url: '',
    });
  };

  const startEdit = (item: GalleryItem) => {
    setEditingId(item.id);
    setNewPhoto({
      title: item.title || '',
      tag: item.tag || 'Haircut',
      barber_name: item.barber_name || barbers[0]?.name || 'Bang Azka',
      description: item.description || '',
      image_url: item.image_url || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setNewPhoto((p) => ({ ...p, image_url: compressedDataUrl }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhoto.title.trim() || !newPhoto.image_url.trim()) {
      return notify('Judul foto dan gambar wajib diisi!');
    }

    setUploadingPhoto(true);
    const payload = {
      title: newPhoto.title.trim(),
      tag: newPhoto.tag,
      barber_name: newPhoto.barber_name,
      description:
        newPhoto.description.trim() || 'Hasil potongan presisi di Azka Barbershop.',
      image_url: newPhoto.image_url.trim(),
    };

    if (editingId) {
      const { error } = await supabase
        .from('gallery')
        .update(payload)
        .eq('id', editingId);
      setUploadingPhoto(false);

      if (error) return notify('Gagal memperbarui dokumentasi: ' + error.message);
      notify(`Dokumentasi "${payload.title}" berhasil diperbarui!`);
    } else {
      const { error } = await supabase.from('gallery').insert(payload);
      setUploadingPhoto(false);

      if (error) return notify('Gagal upload galeri: ' + error.message);
      notify('Foto dokumentasi berhasil dipublikasikan ke halaman utama!');
    }

    resetForm();
    fetchAll();
  };

  const handleDeleteGallery = async (id: string) => {
    if (editingId === id) resetForm();
    await supabase.from('gallery').delete().eq('id', id);
    notify('Foto dokumentasi dihapus.');
    fetchAll();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* FORM UPLOAD / EDIT DOKUMENTASI */}
      <div
        className={`border rounded-2xl p-4 sm:p-5 shadow-xs transition-colors ${
          editingId
            ? 'bg-amber-50/60 border-amber-300'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${
                editingId ? 'bg-amber-600' : 'bg-rose-600'
              }`}
            >
              {editingId ? <Pencil className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 leading-tight">
                {editingId
                  ? 'Edit Dokumentasi & Hasil Potongan'
                  : 'Upload Dokumentasi & Hasil Potongan'}
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-500 mt-0.5">
                {editingId
                  ? 'Perbarui judul, kategori, kapster, keterangan, atau ganti foto.'
                  : 'Foto yang dipublikasikan langsung tampil di galeri halaman pelanggan.'}
              </p>
            </div>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal Edit</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveGallery} className="mt-5 grid md:grid-cols-12 gap-4 sm:gap-5">
          {/* KOLOM KIRI: PICKER FOTO & URL */}
          <div className="md:col-span-5 space-y-3">
            <label className="block border-2 border-dashed border-rose-300 hover:border-rose-600 bg-[#F8F7F4] rounded-2xl p-4 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFileSelect}
                className="hidden"
              />
              {newPhoto.image_url ? (
                <div className="space-y-2.5">
                  <img
                    src={newPhoto.image_url}
                    alt="Preview"
                    className="w-full h-44 sm:h-48 object-cover rounded-xl border border-stone-200"
                  />
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-rose-700 bg-rose-100 px-3 py-1 rounded-lg">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Ketuk foto untuk mengganti gambar</span>
                  </span>
                </div>
              ) : (
                <div className="py-6 space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center mx-auto shadow-xs">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-extrabold text-zinc-900">
                    Pilih Foto dari HP atau Laptop
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Format JPG, PNG, WEBP (Kompresi otomatis)
                  </p>
                </div>
              )}
            </label>

            <div className="relative">
              <LinkIcon className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Atau tempel URL gambar (https://...)"
                value={newPhoto.image_url.startsWith('data:') ? '' : newPhoto.image_url}
                onChange={(e) => setNewPhoto((p) => ({ ...p, image_url: e.target.value }))}
                className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl pl-8 pr-3 py-2.5 text-xs font-medium text-zinc-900 focus:outline-none focus:border-rose-600 focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* KOLOM KANAN: DETAIL INPUT */}
          <div className="md:col-span-7 space-y-3.5">
            <div>
              <label className="block text-xs font-extrabold text-zinc-800 mb-1.5">
                Judul Gaya / Dokumentasi *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Mid Skin Fade + Textured Crop"
                value={newPhoto.title}
                onChange={(e) => setNewPhoto((p) => ({ ...p, title: e.target.value }))}
                className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-rose-600 focus:bg-white transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-800 mb-1.5">
                  <Tag className="w-3.5 h-3.5 text-rose-600" />
                  <span>Kategori</span>
                </label>
                <select
                  value={newPhoto.tag}
                  onChange={(e) => setNewPhoto((p) => ({ ...p, tag: e.target.value }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold text-zinc-900 focus:outline-none focus:border-rose-600 focus:bg-white transition-colors"
                >
                  <option value="Haircut">Haircut</option>
                  <option value="Fade">Fade</option>
                  <option value="Coloring">Coloring</option>
                  <option value="Treatment">Treatment</option>
                  <option value="Studio">Suasana Toko</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-800 mb-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Kapster</span>
                </label>
                <select
                  value={newPhoto.barber_name}
                  onChange={(e) => setNewPhoto((p) => ({ ...p, barber_name: e.target.value }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold text-zinc-900 focus:outline-none focus:border-rose-600 focus:bg-white transition-colors"
                >
                  {barbers.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                  <option value="Azka Studio">Azka Studio</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-zinc-800 mb-1.5">
                Keterangan Singkat
              </label>
              <textarea
                rows={2}
                placeholder="Ceritakan detail potongan atau perawatan..."
                value={newPhoto.description}
                onChange={(e) => setNewPhoto((p) => ({ ...p, description: e.target.value }))}
                className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-zinc-900 focus:outline-none focus:border-rose-600 focus:bg-white transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={uploadingPhoto}
              className={`w-full py-3.5 rounded-xl text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors ${
                editingId
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {editingId ? <Pencil className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              <span>
                {uploadingPhoto
                  ? 'Menyimpan...'
                  : editingId
                  ? 'Simpan Perubahan Dokumentasi'
                  : 'Publikasikan ke Halaman Utama'}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* DAFTAR GALERI TERPUBLIKASI */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <Images className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base">
                Dokumentasi Terpublikasi
              </h3>
              <p className="text-[11px] text-zinc-500">
                Koleksi foto yang tampil di portofolio pelanggan
              </p>
            </div>
          </div>

          <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold px-2.5 py-1 rounded-lg bg-zinc-900 text-amber-400">
            {gallery.length} Foto
          </span>
        </div>

        {gallery.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-stone-200 rounded-2xl bg-[#F8F7F4] space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-stone-200/70 text-zinc-400 flex items-center justify-center mx-auto">
              <ImageIcon className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-zinc-700">Belum ada foto yang diupload</p>
            <p className="text-[11px] text-zinc-500">
              Gunakan form di atas untuk menambahkan dokumentasi pertama.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gallery.map((item) => {
              const tagStyle = TAG_BADGE_STYLES[item.tag] || 'bg-rose-600 text-white';
              const isBeingEdited = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                    isBeingEdited
                      ? 'border-amber-500 bg-amber-50/40 ring-2 ring-amber-200'
                      : 'border-stone-200 bg-[#F8F7F4]'
                  }`}
                >
                  <div>
                    <div className="relative">
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="w-full h-44 object-cover"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 text-[10px] font-extrabold px-2.5 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 ${tagStyle}`}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{item.tag}</span>
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md">
                        <UserCheck className="w-3 h-3 text-amber-700" />
                        <span>{item.barber_name || 'Azka Studio'}</span>
                      </div>
                      <h4 className="font-extrabold text-sm text-zinc-900 pt-0.5">
                        {item.title}
                      </h4>
                      <p className="text-xs text-zinc-600 line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-3.5 pt-1 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => startEdit(item)}
                      className="py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteGallery(item.id)}
                      className="py-2 rounded-xl bg-white hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}