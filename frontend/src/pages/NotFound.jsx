import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Coffee, Home, MapPin } from 'lucide-react';

function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-cream px-4 py-16 text-espresso">
      <div
        className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-terracotta/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 -left-32 h-[26rem] w-[26rem] rounded-full bg-sage/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-xl text-center fade-up">
        <span className="eyebrow">Halaman tidak ditemukan</span>

        <p className="mt-8 font-display text-[clamp(5.5rem,18vw,9rem)] leading-none tracking-[-0.06em] text-terracotta">
          404
        </p>

        <h1 className="text-balance mt-2 font-display text-3xl leading-tight text-espresso md:text-4xl">
          Sepertinya kamu salah meja.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-muted">
          Halaman yang kamu cari tidak ada atau sudah dipindahkan. Kembali ke beranda, atau
          langsung pilih minuman favoritmu.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="btn btn-primary">
            <Home className="h-4 w-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
          <Link to="/menu" className="btn btn-outline">
            <Coffee className="h-4 w-4" aria-hidden="true" />
            Lihat menu
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
            Jl. Patriot No. 12, Tarogong Kidul, Garut
          </span>
          <Link to="/kunjungi" className="link-arrow text-xs">
            <ArrowLeft className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
            Panduan kunjungan
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
