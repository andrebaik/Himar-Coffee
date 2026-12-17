import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { galleryCategoryLabel } from '../../api/gallery.js';

export const photoAlt = (photo) => photo.caption || `Foto ${galleryCategoryLabel(photo.category).toLowerCase()} Himar`;

function GalleryItem({ photo, onOpen }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <li className="mb-4 break-inside-avoid sm:mb-5">
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        className="group block w-full cursor-zoom-in text-left"
        aria-label={`Buka foto: ${photoAlt(photo)}`}
      >
        <span className="relative block overflow-hidden rounded-[var(--radius-card)] bg-crema">
          {failed ? (
            <span className="flex aspect-4/3 flex-col items-center justify-center gap-2 text-sm text-husk">
              <ImageOff className="h-6 w-6 text-sand/40" aria-hidden="true" />
              Foto tidak bisa dimuat
            </span>
          ) : (
            <>
              {!loaded && <span className="skeleton-night absolute inset-0" aria-hidden="true" />}
              <img
                src={photo.image_url}
                alt=""
                loading="lazy"
                decoding="async"
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
                className={`block min-h-40 w-full transition-opacity duration-500 group-hover:opacity-90 ${
                  loaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          )}
        </span>
        {photo.caption && <span className="mt-2 block break-words px-1 text-sm leading-6 text-husk">{photo.caption}</span>}
      </button>
    </li>
  );
}

// Grid bata: kolom CSS supaya foto tegak dan mendatar tetap utuh tanpa dipotong.
export default function GalleryGrid({ photos, onOpen }) {
  return (
    <ul className="columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3">
      {photos.map((photo, index) => (
        <GalleryItem key={photo.id} photo={photo} onOpen={(el) => onOpen(index, el)} />
      ))}
    </ul>
  );
}
