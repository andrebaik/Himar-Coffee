import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock3, MapPin, MessageCircle } from 'lucide-react';

const whatsappUrl = 'https://wa.me/62895620019593';

export default function VisitPanel() {
  return (
    <section className="site-container pb-20 md:pb-28">
      <div className="relative overflow-hidden rounded-[2.25rem] bg-sage-dark px-6 py-12 text-cream shadow-lift md:px-14 md:py-16">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cream/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-espresso/25 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid gap-10 md:grid-cols-[1.15fr_0.85fr] md:items-center md:gap-16">
          <div>
            <span className="eyebrow eyebrow-light">Datang dan duduk</span>
            <h2 className="text-balance mt-5 max-w-xl text-4xl leading-[0.98] text-cream md:text-6xl">
              Sore yang lebih enak dimulai dari Himar.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-cream/70 md:text-base">
              Temui kami di Tarogong Kidul, Garut. Bawa teman, pilih tempat duduk, lalu
              biarkan barista menyiapkan minumanmu.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-light btn-sm"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Tanya sebelum datang
              </a>
              <Link
                to="/kunjungi"
                className="btn btn-sm border-cream/30 bg-transparent text-cream hover:bg-cream/10"
              >
                Detail kunjungan
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-cream/15 bg-cream/[0.07] p-6 backdrop-blur-sm">
            <div className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream/10">
                <Clock3 className="h-5 w-5 text-cream" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-cream">Senin sampai Minggu</p>
                <p className="mt-1 text-sm text-cream/65">10.00 sampai 22.00 WIB</p>
              </div>
            </div>
            <div className="my-5 h-px bg-cream/12" />
            <div className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream/10">
                <MapPin className="h-5 w-5 text-cream" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-cream">Jl. Patriot No. 12</p>
                <p className="mt-1 text-sm text-cream/65">Tarogong Kidul, Garut</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
