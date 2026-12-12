import React from 'react';
import { Link } from 'react-router-dom';
import HimarEmblem from '../components/fx/HimarEmblem.jsx';

// Rute * berada di luar Layout, jadi halaman ini berdiri sendiri.
export default function NotFound() {
  return (
    <main className="flex min-h-[100svh] items-center bg-roast text-foam">
      <div className="wrap grid items-center gap-10 py-16 md:grid-cols-[1fr_auto]">
        <div>
          <p className="text-husk">Error 404</p>
          <h1 className="display mt-3 max-w-[10ch] text-[clamp(3rem,9vw,6.5rem)]">Halaman ini tersesat.</h1>
          <p className="prose-night mt-6 max-w-[42ch] text-lg">
            Seperti domba yang hilang dari kawanan. Tautannya mungkin sudah pindah atau salah ketik.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/beranda" className="btn-sand min-h-14 px-8">
              Ke beranda
            </Link>
            <Link to="/menu" className="btn-ghost min-h-14 px-7">
              Lihat menu
            </Link>
          </div>
        </div>
        <HimarEmblem className="mx-auto w-48 text-sand/15 md:w-80" title="" />
      </div>
    </main>
  );
}
