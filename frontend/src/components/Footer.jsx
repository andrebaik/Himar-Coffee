import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-[#f3ece0]/15 bg-[#1a110c] text-[#fbf7f0]">
      <div className="editorial-container grid gap-12 py-16 md:grid-cols-[1.4fr_0.7fr_0.7fr] md:py-24">
        <div className="max-w-sm space-y-6">
          <Link to="/" className="inline-flex items-center gap-4">
            <img
              src="/logo/himar-logo.webp"
              alt="Logo Himar Coffee Garut"
              className="h-24 w-24 shrink-0 object-contain"
            />
            <div>
              <p className="font-serif text-3xl font-medium leading-none tracking-[-0.04em]">
                Himar Coffee
              </p>
              <p className="mt-2 text-[0.6rem] font-bold uppercase tracking-[0.22em] text-[#e08b65]">
                Tarogong Kidul · Garut
              </p>
            </div>
          </Link>
          <p className="text-sm leading-7 text-[#f3ece0]/65">
            Kedai kopi di Garut untuk minum pelan, bertemu teman, dan pulang membawa cerita yang baik.
          </p>
        </div>

        <div>
          <h2 className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#e08b65]">
            Daftar Isi
          </h2>
          <nav className="mt-6 grid gap-3.5 text-sm" aria-label="Navigasi footer">
            <Link className="text-[#f3ece0]/75 transition hover:text-[#fbf7f0]" to="/">Beranda</Link>
            <Link className="text-[#f3ece0]/75 transition hover:text-[#fbf7f0]" to="/menu">Katalog Menu</Link>
            <Link className="text-[#f3ece0]/75 transition hover:text-[#fbf7f0]" to="/events">Agenda Event</Link>
            <Link className="text-[#f3ece0]/75 transition hover:text-[#fbf7f0]" to="/kunjungi">Kunjungi Kedai</Link>
          </nav>
        </div>

        <div>
          <h2 className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#e08b65]">
            Kedai &amp; Kontak
          </h2>
          <div className="mt-6 grid gap-3.5 text-sm text-[#f3ece0]/75">
            <p>Jl. Patriot No. 12<br />Tarogong Kidul, Garut</p>
            <a
              className="w-fit border-b border-[#f3ece0]/35 pb-0.5 transition hover:border-[#e08b65] hover:text-[#e08b65]"
              href="https://wa.me/62895620019593"
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp barista
            </a>
            <Link
              className="mt-2 text-xs uppercase tracking-[0.14em] text-[#f3ece0]/42 transition hover:text-[#fbf7f0]"
              to="/admin/login"
            >
              Portal admin
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-[#f3ece0]/12">
        <div className="editorial-container flex flex-col gap-2 py-6 text-[0.7rem] uppercase tracking-[0.14em] text-[#f3ece0]/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Himar Coffee Garut</p>
          <p>Buka Setiap Hari · 10.00–22.00 WIB</p>
        </div>
      </div>
    </footer>
  );
}
