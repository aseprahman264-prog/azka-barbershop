export interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  description?: string;
  popular?: boolean;
  active?: boolean;
  image_url?: string;
}

export interface Barber {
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

export interface Booking {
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
  created_at?: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface Transaction {
  id: string;
  customer_name: string;
  barber_name: string;
  items: CartItem[];
  payment_method: string;
  discount?: number;
  total: number;
  created_at?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  tag: string;
  barber_name?: string;
  barber?: string;
  description?: string;
  desc?: string;
  image_url: string;
}

export interface Holiday {
  id: string;
  holiday_date: string;
  barber_id?: string | null;
  reason: string;
}