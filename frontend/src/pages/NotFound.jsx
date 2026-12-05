import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#1a110c] px-6 text-[#fbf7f0]">
      <div className="w-full max-w-xl border border-[#f3ece0]/15 p-10 md:p-16">
        <p className="editorial-kicker text-[#e08b65]">
          <span className="h-px w-7 bg-[#e08b65]" aria-hidden="true" />
          Himar Coffee · Garut
        </p>
        <h1 className="mt-6 font-serif text-7xl font-normal italic leading-none text-[#e08b65] md:text-8xl">
          404
        </h1>
        <p className="mt-6 font-serif text-3xl font-medium leading-tight text-[#fbf7f0]">
          Halaman tidak ditemukan.
        </p>
        <p className="mt-4 text-sm leading-7 text-[#f3ece0]/68">
          Tautan yang kamu buka mungkin sudah berpindah atau tidak tersedia lagi. Kembali ke beranda untuk melihat menu dan jadwal terbaru kami.
        </p>
        <Link
          to="/"
          className="mt-10 inline-flex min-h-12 items-center gap-2.5 bg-[#b5451d] px-6 text-xs font-bold uppercase tracking-[0.14em] text-[#fbf7f0] transition hover:bg-[#cf5326]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
