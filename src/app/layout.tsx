import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AZKA BARBERSHOP • Reservasi & Antrean Online Real-Time',
  description:
    'Pangkas rambut modern & berkelas di AZKA BARBERSHOP. Cek antrean live, pilih kapster favorit, dan dapatkan E-Ticket secara instan.',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="antialiased bg-[#F8F7F4] text-zinc-900">
        {children}
      </body>
    </html>
  );
}