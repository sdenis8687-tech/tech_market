'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, X, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/cn';

interface ProductGalleryProps {
  mainImage: string;
  additionalImages: string[];
  damageImage?: string | null;
  productName: string;
}

interface GalleryItem {
  src: string;
  type: 'photo' | 'damage';
}

export function ProductGallery({ mainImage, additionalImages, damageImage, productName }: ProductGalleryProps) {
  const items: GalleryItem[] = [
    { src: mainImage, type: 'photo' },
    ...additionalImages.map((src) => ({ src, type: 'photo' as const })),
    ...(damageImage ? [{ src: damageImage, type: 'damage' as const }] : []),
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const active = items[activeIndex];

  function prev() {
    setActiveIndex((i) => (i === 0 ? items.length - 1 : i - 1));
  }

  function next() {
    setActiveIndex((i) => (i === items.length - 1 ? 0 : i + 1));
  }

  return (
    <>
      <div className="space-y-3">
        {/* Main image */}
        <div
          className="relative aspect-square rounded-2xl bg-background-secondary overflow-hidden cursor-zoom-in group"
          onClick={() => setLightbox(true)}
        >
          {active.type === 'damage' ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={active.src}
              alt="Схема повреждений"
              className="absolute inset-0 w-full h-full object-contain p-6"
            />
          ) : (
            <Image
              src={active.src}
              alt={productName}
              fill
              className="object-contain p-6 transition-transform duration-300 group-hover:scale-105"
              priority
              unoptimized
            />
          )}

          {items.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-background/80 backdrop-blur-sm text-foreground-muted hover:text-foreground transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-background/80 backdrop-blur-sm text-foreground-muted hover:text-foreground transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Counter */}
          {items.length > 1 && (
            <span className="absolute bottom-3 right-3 px-2 py-0.5 text-xs bg-background/80 backdrop-blur-sm rounded-md text-foreground-muted">
              {activeIndex + 1} / {items.length}
            </span>
          )}

          {/* Damage label */}
          {active.type === 'damage' && (
            <span className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 text-xs font-medium bg-grade-fair/90 text-white rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5" />
              Схема повреждений
            </span>
          )}
        </div>

        {/* Thumbnails */}
        {items.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {items.map((item, i) => (
              <button
                key={i}
                onClick={() => setActiveIndex(i)}
                className={cn(
                  'relative w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-colors',
                  i === activeIndex ? 'border-brand-red' : 'border-border hover:border-foreground-muted',
                )}
              >
                {item.type === 'damage' ? (
                  <div className="w-full h-full flex items-center justify-center bg-grade-fair/10">
                    <AlertTriangle className="w-5 h-5 text-grade-fair" />
                  </div>
                ) : (
                  <Image src={item.src} alt="" fill className="object-contain p-1" unoptimized />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
            onClick={() => setLightbox(false)}
          >
            <button className="absolute top-4 right-4 p-2 text-white/70 hover:text-white">
              <X className="w-6 h-6" />
            </button>
            <div className="relative w-full h-full max-w-4xl max-h-[80vh] m-8" onClick={(e) => e.stopPropagation()}>
              {active.type === 'damage' ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={active.src}
                  alt="Схема повреждений"
                  className="absolute inset-0 w-full h-full object-contain"
                />
              ) : (
                <Image
                  src={active.src}
                  alt={productName}
                  fill
                  className="object-contain"
                  unoptimized
                />
              )}
              {items.length > 1 && (
                <>
                  <button onClick={prev} className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/20">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button onClick={next} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/20">
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
