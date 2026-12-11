import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="craft-ui-layer flex min-h-screen items-center justify-center bg-[#1e1d19] px-6 text-white">
      <div className="w-full max-w-xl border border-[#c7a17a]/45 bg-black p-10 md:p-16">
        <p
          className="text-3xl text-[#c7a17a]"
          style={{ fontFamily: 'var(--craft-font-script)' }}
        >
          Himar Coffee · Garut
        </p>
        <h1
          className="mt-4 text-7xl uppercase leading-none text-white md:text-8xl"
          style={{ fontFamily: 'var(--craft-font-display)' }}
        >
          404
        </h1>
        <p
          className="mt-4 text-3xl uppercase leading-tight text-white"
          style={{ fontFamily: 'var(--craft-font-display)' }}
        >
          Halaman tidak ditemukan.
        </p>
        <p className="mt-4 text-sm leading-7 text-white/75">
          Tautan yang kamu buka mungkin sudah berpindah atau tidak tersedia lagi. Kembali ke beranda untuk melihat menu dan jadwal terbaru kami.
        </p>
        <Link
          to="/"
          className="mt-10 inline-flex min-h-12 items-center gap-2.5 border border-white bg-white px-6 text-xs font-bold uppercase tracking-[0.16em] text-black transition hover:border-[#c7a17a] hover:bg-[#c7a17a] hover:text-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
