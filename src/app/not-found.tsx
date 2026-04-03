import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="flex-1 flex items-center justify-center">
      <div className="text-center px-4 py-20">
        <div className="text-8xl font-bold text-brand-red/20 mb-4">404</div>
        <h1 className="text-2xl font-bold text-foreground">Страница не найдена</h1>
        <p className="text-foreground-muted mt-2 mb-6">Возможно, товар был продан или страница перемещена</p>
        <Link href="/catalog">
          <Button leftIcon={<ArrowLeft className="w-4 h-4" />}>
            В каталог
          </Button>
        </Link>
      </div>
    </main>
  );
}
