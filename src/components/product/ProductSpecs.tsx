'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/cn';
import type { ProductSpecs as Specs } from '@/types/product';

interface ProductSpecsProps {
  specs: Specs | null;
  description: string;
  aiDescription?: string | null;
}

const specLabels: Record<string, string> = {
  brand: 'Бренд',
  model: 'Модель',
  screen: 'Экран',
  screenSize: 'Диагональ',
  processor: 'Процессор',
  ram: 'Оперативная память',
  storage: 'Память',
  camera: 'Камера',
  battery: 'Батарея',
  os: 'ОС',
  gpu: 'Видеокарта',
  weight: 'Вес',
  resolution: 'Разрешение',
  panelType: 'Тип матрицы',
  refreshRate: 'Частота обновления',
  smartTv: 'Smart TV',
  hdmi: 'HDMI',
  sensorType: 'Тип сенсора',
  megapixels: 'Мегапиксели',
  lens: 'Объектив',
  video: 'Видео',
  power: 'Мощность',
  voltage: 'Напряжение',
  type: 'Тип',
};

export function ProductSpecsTable({ specs, description, aiDescription }: ProductSpecsProps) {
  const [activeTab, setActiveTab] = useState<'description' | 'specs' | 'condition'>('description');

  const tabs = [
    { id: 'description' as const, label: 'Описание' },
    { id: 'specs' as const, label: 'Характеристики' },
    { id: 'condition' as const, label: 'Состояние' },
  ];

  const specEntries = specs
    ? Object.entries(specs).filter(([, v]) => v != null && v !== '')
    : [];

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium transition-colors relative',
              activeTab === tab.id
                ? 'text-brand-red'
                : 'text-foreground-muted hover:text-foreground',
            )}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-red"
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="py-6">
        <AnimatePresence mode="wait">
          {activeTab === 'description' && (
            <motion.div
              key="description"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              {aiDescription ? (
                <p className="text-sm text-foreground-secondary leading-relaxed">{aiDescription}</p>
              ) : (
                <p className="text-sm text-foreground-muted italic">Описание будет добавлено</p>
              )}
            </motion.div>
          )}

          {activeTab === 'specs' && (
            <motion.div
              key="specs"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              {specEntries.length > 0 ? (
                <table className="w-full text-sm">
                  <tbody>
                    {specEntries.map(([key, value]) => (
                      <tr key={key} className="border-b border-border-light last:border-0">
                        <td className="py-2.5 pr-4 text-foreground-muted w-40">
                          {specLabels[key] || key}
                        </td>
                        <td className="py-2.5 text-foreground font-medium">{String(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-foreground-muted italic">Характеристики будут добавлены</p>
              )}
            </motion.div>
          )}

          {activeTab === 'condition' && (
            <motion.div
              key="condition"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <p className="text-sm text-foreground-secondary">{description}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
