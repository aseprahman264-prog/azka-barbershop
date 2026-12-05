/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useMemo } from 'react';
import { supabase, formatRupiah } from '@/lib/supabase';
import {
  Plus,
  UserPlus,
  Upload,
  CalendarOff,
  Trash2,
  Star,
  Scissors,
  Pencil,
  X,
  Users,
  Calendar,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Link as LinkIcon,
  Hash,
  Clock,
  KeyRound,
  Save,
} from 'lucide-react';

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

interface BarberReview {
  id: string;
  barber_id: string;
  rating: number;
}

interface Holiday {
  id: string;
  holiday_date: string;
  barber_id?: string | null;
  reason: string;
}

interface ServicesTabProps {
  todayStr: string;
  services: Service[];
  barbers: Barber[];
  reviews?: BarberReview[];
  holidays: Holiday[];
  timeSlots: string[];
  currentAdminPin: string;
  notify: (msg: string) => void;
  fetchAll: () => void;
}

const DEFAULT_CATEGORIES = ['Haircut', 'Coloring', 'Treatment'];

const CATEGORY_BADGE_STYLES: Record<string, string> = {
  Haircut: 'bg-amber-600 text-white',
  Coloring: 'bg-violet-600 text-white',
  Treatment: 'bg-emerald-600 text-white',
  Shaving: 'bg-sky-600 text-white',
  Styling: 'bg-rose-600 text-white',
  Pomade: 'bg-zinc-800 text-amber-400',
};

function generateInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.trim().slice(0, 2).toUpperCase();
}

export default function ServicesTab({
  todayStr,
  services,
  barbers,
  reviews = [],
  holidays,
  timeSlots,
  currentAdminPin,
  notify,
  fetchAll,
}: ServicesTabProps) {
  const [showAddService, setShowAddService] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [newSrv, setNewSrv] = useState({
    name: '',
    category: 'Haircut',
    price: '',
    duration: '45',
    description: '',
    popular: false,
    image_url: '',
  });

  const [showAddBarber, setShowAddBarber] = useState(false);
  const [editingBarberId, setEditingBarberId] = useState<string | null>(null);
  const [newBrb, setNewBrb] = useState({
    name: '',
    role: 'Senior Barber',
    experience: '3 Tahun Pengalaman',
    specialty: 'Fade, Classic & Modern Cut',
    code: '',
  });

  const [newHoliday, setNewHoliday] = useState({
    holiday_date: todayStr,
    barber_id: 'ALL',
    reason: '',
  });

  // State pengaturan slot jam & PIN admin
  const [newSlotInput, setNewSlotInput] = useState('');
  const [pinDraft, setPinDraft] = useState('');
  const [showPinText, setShowPinText] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const availableCategories = useMemo(() => {
    const existing = services
      .map((s) => s.category?.trim())
      .filter((c): c is string => Boolean(c));
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...existing]));
  }, [services]);

  const barberRatingMap = useMemo(() => {
    const map: Record<string, { avgRating: string; reviewCount: number }> = {};

    barbers.forEach((b) => {
      const barberRevs = reviews.filter((r) => r.barber_id === b.id);
      if (barberRevs.length === 0) {
        map[b.id] = {
          avgRating: '0.0',
          reviewCount: 0,
        };
      } else {
        const sum = barberRevs.reduce((acc, r) => acc + Number(r.rating || 0), 0);
        map[b.id] = {
          avgRating: (sum / barberRevs.length).toFixed(1),
          reviewCount: barberRevs.length,
        };
      }
    });

    return map;
  }, [barbers, reviews]);

  // --- KELOLA SLOT JAM BOOKING ---
  const handleAddTimeSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = newSlotInput.trim();
    if (!formatted) return;
    if (timeSlots.includes(formatted)) {
      return notify(`Jam ${formatted} sudah ada dalam daftar.`);
    }

    const updatedSlots = [...timeSlots, formatted].sort();
    setSavingSettings(true);
    const { error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, time_slots: updatedSlots });
    setSavingSettings(false);

    if (error) return notify('Gagal menambah jam: ' + error.message);
    setNewSlotInput('');
    notify(`Slot jam ${formatted} WIB berhasil ditambahkan!`);
    fetchAll();
  };

  const handleRemoveTimeSlot = async (slotToRemove: string) => {
    if (timeSlots.length <= 1) {
      return notify('Minimal harus tersisa 1 slot jam booking.');
    }
    const updatedSlots = timeSlots.filter((s) => s !== slotToRemove);
    setSavingSettings(true);
    const { error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, time_slots: updatedSlots });
    setSavingSettings(false);

    if (error) return notify('Gagal menghapus jam: ' + error.message);
    notify(`Slot jam ${slotToRemove} WIB dihapus.`);
    fetchAll();
  };

  // --- KELOLA SANDI / PIN ADMIN ---
  const handleUpdateAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinDraft.trim();
    if (cleanPin.length < 4) {
      return notify('Sandi / PIN baru minimal 4 karakter.');
    }

    setSavingSettings(true);
    const { error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, admin_pin: cleanPin });
    setSavingSettings(false);

    if (error) return notify('Gagal menyimpan sandi baru: ' + error.message);
    setPinDraft('');
    notify('Sandi / PIN masuk Admin berhasil diperbarui!');
    fetchAll();
  };

  const handleServiceImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setNewSrv((p) => ({ ...p, image_url: compressedDataUrl }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const resetServiceForm = () => {
    setNewSrv({
      name: '',
      category: 'Haircut',
      price: '',
      duration: '45',
      description: '',
      popular: false,
      image_url: '',
    });
    setIsCustomCategory(false);
    setEditingServiceId(null);
    setShowAddService(false);
  };

  const startEditService = (srv: Service) => {
    setEditingServiceId(srv.id);
    setIsCustomCategory(false);
    setNewSrv({
      name: srv.name || '',
      category: srv.category || 'Haircut',
      price: String(srv.price || ''),
      duration: String(srv.duration || '45'),
      description: srv.description || '',
      popular: Boolean(srv.popular),
      image_url: srv.image_url || '',
    });
    setShowAddService(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCategory = newSrv.category.trim();
    if (!newSrv.name.trim() || !newSrv.price || !cleanCategory) return;

    const payload = {
      name: newSrv.name.trim(),
      category: cleanCategory,
      price: Number(newSrv.price),
      duration: Number(newSrv.duration) || 45,
      description:
        newSrv.description.trim() || 'Layanan perawatan rambut profesional Azka Barbershop.',
      popular: newSrv.popular,
      image_url: newSrv.image_url || null,
    };

    if (editingServiceId) {
      const { error } = await supabase
        .from('services')
        .update(payload)
        .eq('id', editingServiceId);
      if (error) return notify('Gagal update layanan: ' + error.message);
      notify(`Menu "${payload.name}" berhasil diperbarui!`);
    } else {
      const { error } = await supabase.from('services').insert({ ...payload, active: true });
      if (error) return notify('Gagal tambah layanan: ' + error.message);
      notify(`Menu "${payload.name}" (${cleanCategory}) berhasil ditambahkan!`);
    }

    resetServiceForm();
    fetchAll();
  };

  const handleDeleteService = async (id: string, name: string) => {
    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) return notify('Gagal menghapus: ' + error.message);
    notify(`Layanan "${name}" dihapus.`);
    fetchAll();
  };

  const toggleServiceActive = async (srv: Service) => {
    await supabase.from('services').update({ active: !srv.active }).eq('id', srv.id);
    fetchAll();
  };

  const resetBarberForm = () => {
    setNewBrb({
      name: '',
      role: 'Senior Barber',
      experience: '3 Tahun Pengalaman',
      specialty: 'Fade, Classic & Modern Cut',
      code: '',
    });
    setEditingBarberId(null);
    setShowAddBarber(false);
  };

  const startEditBarber = (brb: Barber) => {
    setEditingBarberId(brb.id);
    setNewBrb({
      name: brb.name || '',
      role: brb.role || 'Senior Barber',
      experience: brb.experience || '3 Tahun Pengalaman',
      specialty: brb.specialty || 'Fade, Classic & Modern Cut',
      code: brb.code || '',
    });
    setShowAddBarber(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newBrb.name.trim();
    if (!cleanName) return;

    const initials = generateInitials(cleanName);
    const nextCode =
      newBrb.code.trim().toUpperCase() ||
      String.fromCharCode(65 + (barbers.length % 26));

    if (editingBarberId) {
      const { error } = await supabase
        .from('barbers')
        .update({
          name: cleanName,
          role: newBrb.role.trim() || 'Senior Barber',
          experience: newBrb.experience.trim() || '3 Tahun Pengalaman',
          specialty: newBrb.specialty.trim() || 'Fade, Classic & Modern Cut',
          initials,
          code: nextCode,
        })
        .eq('id', editingBarberId);

      if (error) return notify('Gagal update kapster: ' + error.message);
      notify(`Data kapster "${cleanName}" berhasil diperbarui!`);
    } else {
      const { error } = await supabase.from('barbers').insert({
        name: cleanName,
        role: newBrb.role.trim() || 'Senior Barber',
        experience: newBrb.experience.trim() || '3 Tahun Pengalaman',
        specialty: newBrb.specialty.trim() || 'Fade, Classic & Modern Cut',
        rating: 0,
        available: true,
        initials,
        code: nextCode,
      });

      if (error) return notify('Gagal tambah kapster: ' + error.message);
      notify(`Kapster ${cleanName} (Kode ${nextCode}) ditambahkan!`);
    }

    resetBarberForm();
    fetchAll();
  };

  const handleDeleteBarber = async (id: string, name: string) => {
    const { error } = await supabase.from('barbers').delete().eq('id', id);
    if (error) return notify('Gagal menghapus kapster: ' + error.message);
    if (editingBarberId === id) resetBarberForm();
    notify(`Kapster "${name}" dihapus.`);
    fetchAll();
  };

  const toggleBarberAvailable = async (brb: Barber) => {
    await supabase.from('barbers').update({ available: !brb.available }).eq('id', brb.id);
    notify(`${brb.name} diset menjadi ${!brb.available ? 'Masuk' : 'Libur'}.`);
    fetchAll();
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHoliday.holiday_date) return;
    const { error } = await supabase.from('holidays').insert({
      holiday_date: newHoliday.holiday_date,
      barber_id: newHoliday.barber_id === 'ALL' ? null : newHoliday.barber_id,
      reason:
        newHoliday.reason.trim() ||
        (newHoliday.barber_id === 'ALL' ? 'Toko Tutup / Libur' : 'Kapster Libur'),
    });
    if (error) return notify('Gagal simpan libur: ' + error.message);
    setNewHoliday((p) => ({ ...p, reason: '' }));
    notify('Jadwal libur berhasil disimpan & langsung berlaku di form booking!');
    fetchAll();
  };

  const handleDeleteHoliday = async (id: string) => {
    await supabase.from('holidays').delete().eq('id', id);
    notify('Jadwal libur dihapus.');
    fetchAll();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* HEADER */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 leading-tight">
              Menu Harga, Kapster &amp; Pengaturan Toko
            </h2>
            <p className="text-[11px] sm:text-xs text-zinc-500 mt-0.5">
              Kelola paket harga, profil kapster, jadwal libur, jam booking, dan sandi admin
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <button
            type="button"
            onClick={() => (showAddService ? resetServiceForm() : setShowAddService(true))}
            className="bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            {showAddService ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddService ? 'Tutup Form' : 'Tambah Menu'}</span>
          </button>

          <button
            type="button"
            onClick={() => (showAddBarber ? resetBarberForm() : setShowAddBarber(true))}
            className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            {showAddBarber ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{showAddBarber ? 'Tutup Kapster' : 'Tambah Kapster'}</span>
          </button>
        </div>
      </div>

      {/* FORM TAMBAH / EDIT MENU */}
      {showAddService && (
        <form
          onSubmit={handleSaveService}
          className="bg-violet-50 border border-violet-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center">
                {editingServiceId ? <Pencil className="w-3.5 h-3.5" /> : <Plus className="w-4 h-4" />}
              </span>
              <h3 className="text-sm font-extrabold text-violet-950">
                {editingServiceId ? 'Edit Menu, Foto & Harga' : 'Tambah Menu, Foto & Harga Baru'}
              </h3>
            </div>

            {editingServiceId && (
              <button
                type="button"
                onClick={resetServiceForm}
                className="text-xs font-bold text-rose-700 bg-white border border-rose-200 px-2.5 py-1 rounded-lg flex items-center gap-1 hover:bg-rose-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal Edit</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3.5 rounded-xl border border-stone-200">
            <label className="w-full sm:w-44 h-28 border-2 border-dashed border-violet-300 hover:border-violet-600 bg-[#F8F7F4] rounded-xl flex flex-col items-center justify-center cursor-pointer overflow-hidden shrink-0 transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleServiceImageSelect}
                className="hidden"
              />
              {newSrv.image_url ? (
                <img
                  src={newSrv.image_url}
                  alt="Preview Menu"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-2">
                  <div className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center mx-auto mb-1.5">
                    <Upload className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-extrabold text-violet-900 block">
                    Upload Foto Menu
                  </span>
                  <span className="text-[10px] text-zinc-500">JPG / PNG / WEBP</span>
                </div>
              )}
            </label>

            <div className="flex-1 w-full space-y-2">
              <p className="text-xs font-extrabold text-zinc-800">
                Foto Ilustrasi Price List (Opsional)
              </p>
              <div className="relative">
                <LinkIcon className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Atau tempel link gambar (https://...)"
                  value={newSrv.image_url.startsWith('data:') ? '' : newSrv.image_url}
                  onChange={(e) => setNewSrv((p) => ({ ...p, image_url: e.target.value }))}
                  className="w-full bg-[#F8F7F4] border border-stone-300 rounded-xl pl-8 pr-3 py-2 text-xs text-zinc-900 focus:outline-none focus:border-violet-600 focus:bg-white"
                />
              </div>
              {newSrv.image_url && (
                <button
                  type="button"
                  onClick={() => setNewSrv((p) => ({ ...p, image_url: '' }))}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg hover:bg-rose-100 transition-colors"
                >
                  <X className="w-3 h-3" />
                  <span>Hapus Foto</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Nama Layanan (misal: Hair Tonic)"
              value={newSrv.name}
              onChange={(e) => setNewSrv((p) => ({ ...p, name: e.target.value }))}
              className="sm:col-span-2 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-violet-600"
            />

            {!isCustomCategory ? (
              <select
                value={newSrv.category}
                onChange={(e) => {
                  if (e.target.value === '__NEW__') {
                    setIsCustomCategory(true);
                    setNewSrv((p) => ({ ...p, category: '' }));
                  } else {
                    setNewSrv((p) => ({ ...p, category: e.target.value }));
                  }
                }}
                className="bg-white border border-stone-300 rounded-xl px-3 py-2.5 text-sm font-bold text-zinc-900 focus:outline-none focus:border-violet-600"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__NEW__">+ Tambah Kategori Baru...</option>
              </select>
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Ketik kategori baru..."
                  value={newSrv.category}
                  onChange={(e) => setNewSrv((p) => ({ ...p, category: e.target.value }))}
                  className="w-full min-w-0 bg-white border-2 border-violet-600 rounded-xl px-3 py-2 text-sm font-bold text-zinc-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomCategory(false);
                    setNewSrv((p) => ({ ...p, category: availableCategories[0] || 'Haircut' }));
                  }}
                  title="Kembali ke pilihan kategori"
                  className="p-2.5 rounded-xl bg-white border border-stone-300 text-zinc-600 hover:text-rose-600 hover:border-rose-300 shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <input
              type="number"
              required
              placeholder="Harga (Rp)"
              value={newSrv.price}
              onChange={(e) => setNewSrv((p) => ({ ...p, price: e.target.value }))}
              className="bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 font-[family-name:var(--font-mono)] font-bold focus:outline-none focus:border-violet-600"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Deskripsi singkat layanan..."
              value={newSrv.description}
              onChange={(e) => setNewSrv((p) => ({ ...p, description: e.target.value }))}
              className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-violet-600"
            />
            <label className="flex items-center gap-2 text-xs font-extrabold text-zinc-800 bg-white px-3.5 py-2.5 rounded-xl border border-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newSrv.popular}
                onChange={(e) => setNewSrv((p) => ({ ...p, popular: e.target.checked }))}
                className="accent-amber-600"
              />
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>Label Favorit</span>
            </label>
            <button
              type="submit"
              className="bg-violet-600 hover:bg-violet-700 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs transition-colors"
            >
              {editingServiceId ? 'Update Menu' : 'Simpan Menu'}
            </button>
          </div>
        </form>
      )}

      {/* FORM TAMBAH / EDIT KAPSTER */}
      {showAddBarber && (
        <form
          onSubmit={handleSaveBarber}
          className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                {editingBarberId ? <Pencil className="w-3.5 h-3.5" /> : <UserPlus className="w-4 h-4" />}
              </span>
              <h3 className="text-sm font-extrabold text-amber-950">
                {editingBarberId ? 'Edit Data Kapster' : 'Tambah Kapster Baru'}
              </h3>
            </div>

            {editingBarberId && (
              <button
                type="button"
                onClick={resetBarberForm}
                className="text-xs font-bold text-rose-700 bg-white border border-rose-200 px-2.5 py-1 rounded-lg flex items-center gap-1 hover:bg-rose-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal Edit</span>
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-12 gap-3">
            <input
              type="text"
              required
              placeholder="Nama Kapster (misal: Mas Andi)"
              value={newBrb.name}
              onChange={(e) => setNewBrb((p) => ({ ...p, name: e.target.value }))}
              className="sm:col-span-4 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-amber-600"
            />
            <input
              type="text"
              maxLength={3}
              placeholder="Kode (A / B)"
              value={newBrb.code}
              onChange={(e) => setNewBrb((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
              className="sm:col-span-2 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-[family-name:var(--font-mono)] font-extrabold text-zinc-900 uppercase focus:outline-none focus:border-amber-600"
            />
            <input
              type="text"
              placeholder="Jabatan (Senior Barber)"
              value={newBrb.role}
              onChange={(e) => setNewBrb((p) => ({ ...p, role: e.target.value }))}
              className="sm:col-span-3 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-amber-600"
            />
            <input
              type="text"
              placeholder="Pengalaman (misal: 3 Tahun Pengalaman)"
              value={newBrb.experience}
              onChange={(e) => setNewBrb((p) => ({ ...p, experience: e.target.value }))}
              className="sm:col-span-3 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-amber-600"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Spesialisasi (Skin Fade, Crop, Classic)"
              value={newBrb.specialty}
              onChange={(e) => setNewBrb((p) => ({ ...p, specialty: e.target.value }))}
              className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-amber-600"
            />
            <button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs transition-colors"
            >
              {editingBarberId ? 'Update Kapster' : 'Simpan Kapster'}
            </button>
          </div>
        </form>
      )}

      {/* PENGATURAN SLOT JAM BOOKING & SANDI ADMIN */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* SLOT JAM TERSEDIA (WIB) */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base">
                Atur Jam Tersedia Booking (WIB)
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-500">
                Tambah atau hapus jam yang muncul di halaman booking pelanggan
              </p>
            </div>
          </div>

          <form onSubmit={handleAddTimeSlot} className="flex items-center gap-2">
            <input
              type="time"
              required
              value={newSlotInput}
              onChange={(e) => setNewSlotInput(e.target.value)}
              className="bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
            <button
              type="submit"
              disabled={savingSettings}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Jam</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {timeSlots.map((slot) => (
              <div
                key={slot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F7F4] border border-stone-200 font-[family-name:var(--font-mono)] text-xs font-extrabold text-zinc-900"
              >
                <span>{slot}</span>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleRemoveTimeSlot(slot)}
                  title={`Hapus jam ${slot}`}
                  className="text-zinc-400 hover:text-rose-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* SANDI / PIN MASUK ADMIN */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-zinc-900 text-amber-400 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base">
                Sandi / PIN Masuk Admin
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-500">
                Ubah sandi login panel admin kapan saja tanpa deploy ulang
              </p>
            </div>
          </div>

          <div className="bg-[#F8F7F4] border border-stone-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="text-xs">
              <span className="text-zinc-500 font-semibold block">Sandi Saat Ini:</span>
              <span className="font-[family-name:var(--font-mono)] font-extrabold text-zinc-900">
                {showPinText ? currentAdminPin : '••••••••'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPinText((p) => !p)}
              className="p-2 rounded-lg bg-white border border-stone-200 text-zinc-600 hover:text-zinc-900 transition-colors"
              title={showPinText ? 'Sembunyikan Sandi' : 'Lihat Sandi'}
            >
              {showPinText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <form onSubmit={handleUpdateAdminPin} className="flex items-center gap-2">
            <input
              type="text"
              required
              maxLength={32}
              placeholder="Ketik sandi / PIN baru..."
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value)}
              className="flex-1 min-w-0 bg-[#F8F7F4] border border-stone-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none focus:border-amber-600 focus:bg-white"
            />
            <button
              type="submit"
              disabled={savingSettings}
              className="bg-zinc-900 hover:bg-amber-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-amber-400" />
              <span>Simpan</span>
            </button>
          </form>
        </div>
      </div>

      {/* JADWAL LIBUR */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <CalendarOff className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base">
              Atur Jadwal Libur Toko / Kapster
            </h3>
            <p className="text-[11px] sm:text-xs text-zinc-500">
              Tanggal libur otomatis mengunci slot booking pelanggan
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddHoliday}
          className="grid sm:grid-cols-12 gap-3 bg-[#F8F7F4] p-3.5 sm:p-4 rounded-xl border border-stone-200"
        >
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-extrabold text-zinc-700 mb-1">
              Tanggal Libur
            </label>
            <input
              type="date"
              required
              value={newHoliday.holiday_date}
              onChange={(e) => setNewHoliday((p) => ({ ...p, holiday_date: e.target.value }))}
              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-[family-name:var(--font-mono)] font-bold text-zinc-900 focus:outline-none focus:border-rose-600"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-extrabold text-zinc-700 mb-1">
              Siapa yang Libur?
            </label>
            <select
              value={newHoliday.barber_id}
              onChange={(e) => setNewHoliday((p) => ({ ...p, barber_id: e.target.value }))}
              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-zinc-900 focus:outline-none focus:border-rose-600"
            >
              <option value="ALL">Seluruh Toko Libur (Semua Kapster)</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>
                  Kapster: {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-extrabold text-zinc-700 mb-1">
              Keterangan / Alasan
            </label>
            <input
              type="text"
              placeholder="Misal: Libur Hari Raya / Izin"
              value={newHoliday.reason}
              onChange={(e) => setNewHoliday((p) => ({ ...p, reason: e.target.value }))}
              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-zinc-900 focus:outline-none focus:border-rose-600"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs flex items-center justify-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Set Libur</span>
            </button>
          </div>
        </form>

        {holidays.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {holidays.map((h) => {
              const brb = barbers.find((b) => b.id === h.barber_id);
              return (
                <div
                  key={h.id}
                  className="p-3 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-xs font-extrabold text-rose-700">
                      <Calendar className="w-3 h-3" />
                      <span>{h.holiday_date}</span>
                    </span>
                    <p className="font-extrabold text-xs text-zinc-900 mt-0.5 truncate">
                      {brb ? `Kapster: ${brb.name}` : 'Seluruh Toko Libur'}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">{h.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHoliday(h.id)}
                    className="p-2 rounded-lg bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-stone-200 hover:border-rose-600 shrink-0 transition-colors"
                    title="Hapus Jadwal Libur"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* DAFTAR KAPSTER */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base">
                Daftar Kapster, Status Kehadiran &amp; Rating
              </h3>
              <p className="text-[11px] text-zinc-500">
                Klik ikon pensil untuk mengubah nama, kode antrean, atau spesialisasi kapster
              </p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {barbers.map((b) => {
            const stat = barberRatingMap[b.id] || {
              avgRating: '0.0',
              reviewCount: 0,
            };

            return (
              <div
                key={b.id}
                className="p-3.5 sm:p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {b.code && (
                      <span className="font-[family-name:var(--font-mono)] text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-zinc-900 text-amber-400 inline-flex items-center gap-0.5">
                        <Hash className="w-2.5 h-2.5" />
                        {b.code}
                      </span>
                    )}
                    <p className="font-extrabold text-sm text-zinc-900 truncate">{b.name}</p>
                    <span className="text-[11px] font-bold text-amber-700 inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span className="font-[family-name:var(--font-mono)]">
                        {stat.reviewCount > 0 ? stat.avgRating : 'Baru'}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-semibold">
                        ({stat.reviewCount})
                      </span>
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5 truncate">{b.role}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditBarber(b)}
                    className="p-2 rounded-lg bg-white hover:bg-amber-600 text-amber-700 hover:text-white border border-stone-200 hover:border-amber-600 transition-colors"
                    title="Edit Nama & Profil Kapster"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBarberAvailable(b)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1 transition-colors ${
                      b.available
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    {b.available ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Masuk</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Libur</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteBarber(b.id, b.name)}
                    className="p-2 rounded-lg bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-stone-200 hover:border-rose-600 transition-colors"
                    title="Hapus Kapster"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DAFTAR MENU & TARIF */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-extrabold text-zinc-900 text-sm sm:text-base">
                Daftar Menu &amp; Tarif Layanan
              </h3>
              <p className="text-[11px] text-zinc-500">
                Kelola harga, tampilan di halaman pelanggan, dan foto layanan
              </p>
            </div>
          </div>

          <span className="font-[family-name:var(--font-mono)] text-xs font-extrabold px-2.5 py-1 rounded-lg bg-zinc-900 text-amber-400">
            {services.length} Menu
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {services.map((srv) => {
            const catStyle =
              CATEGORY_BADGE_STYLES[srv.category] || 'bg-violet-600 text-white';

            return (
              <div
                key={srv.id}
                className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {srv.image_url ? (
                    <img
                      src={srv.image_url}
                      alt={srv.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-stone-200"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                      <Scissors className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${catStyle}`}
                      >
                        {srv.category}
                      </span>
                      {srv.popular && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 inline-flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                          <span>Favorit</span>
                        </span>
                      )}
                    </div>
                    <p className="font-extrabold text-sm text-zinc-900 mt-1 truncate">
                      {srv.name}
                    </p>
                    <p className="font-[family-name:var(--font-mono)] text-xs sm:text-sm font-extrabold text-emerald-700">
                      {formatRupiah(srv.price)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditService(srv)}
                    className="p-2 rounded-lg bg-white hover:bg-violet-600 text-violet-700 hover:text-white border border-stone-200 hover:border-violet-600 transition-colors"
                    title="Edit Menu / Tambah Foto"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleServiceActive(srv)}
                    className={`px-2.5 py-2 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors ${
                      srv.active !== false
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-stone-300 hover:bg-stone-400 text-zinc-800'
                    }`}
                  >
                    {srv.active !== false ? (
                      <>
                        <Eye className="w-3 h-3" />
                        <span className="hidden sm:inline">Tampil</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span className="hidden sm:inline">Sembunyi</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteService(srv.id, srv.name)}
                    className="p-2 rounded-lg bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-stone-200 hover:border-rose-600 transition-colors"
                    title="Hapus Layanan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}