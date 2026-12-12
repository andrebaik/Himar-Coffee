import React from 'react';
import WaveDivider from './WaveDivider.jsx';

// Pita judul halaman berwarna crema, ditutup gelombang ke warna utama.
export default function PageHeader({ title, description, children, shape = 'pour' }) {
  return (
    <>
      <header className="bg-crema">
        <div className="wrap pb-4 pt-8 md:pb-6 md:pt-14">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="display text-[clamp(3rem,9vw,6rem)]">{title}</h1>
              {description && <p className="mt-4 max-w-[46ch] text-foam/75">{description}</p>}
            </div>
            {children}
          </div>
        </div>
      </header>
      <WaveDivider from="crema" to="roast" shape={shape} />
    </>
  );
}
