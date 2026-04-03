'use client';

import { useState } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/cn';

interface DamageReportProps {
  damageImage: string;
  defects: string[];
}

export function DamageReport({ damageImage, defects }: DamageReportProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="rounded-2xl border border-grade-fair/30 bg-grade-fair/5 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-grade-fair" />
          <h3 className="text-sm font-semibold text-foreground">Схема повреждений</h3>
          <span className="text-xs text-foreground-hint">({defects.length} дефектов)</span>
        </div>
        <ChevronDown className={cn('w-4 h-4 text-foreground-muted transition-transform', expanded && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4">
              {/* SVG diagram */}
              <div className="rounded-xl bg-background overflow-hidden border border-border-light">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={damageImage}
                  alt="Схема повреждений"
                  className="w-full h-auto"
                />
              </div>

              {/* Defect list */}
              <ul className="mt-3 space-y-1">
                {defects.map((d) => (
                  <li key={d} className="flex items-center gap-2 text-sm text-foreground-muted">
                    <span className="w-1.5 h-1.5 rounded-full bg-grade-fair shrink-0" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
