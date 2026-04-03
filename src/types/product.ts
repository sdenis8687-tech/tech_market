export type ConditionGrade = 'excellent' | 'good' | 'fair';

export interface Product {
  sku: string;
  name: string;
  category: string;
  categorySlug: string;
  price: number;
  description: string;
  city: string;
  address: string;

  // Б/У специфика
  conditionGrade: ConditionGrade;
  conditionText: string;
  parsedDefects: string[];
  estimatedNewPrice: number | null;
  savingsPercent: number | null;
  checklist: ProductChecklist | null;
  includedItems: string[] | null;

  // AI-генерируемые поля
  specs: ProductSpecs | null;
  aiDescription: string | null;

  // Изображения
  mainImage: string;
  hasRealPhoto: boolean;
  additionalImages: string[];
  damageImage: string | null;
  hasDamageReport: boolean;
}

export interface ProductChecklist {
  screen?: boolean;
  battery?: boolean;
  camera?: boolean;
  buttons?: boolean;
  ports?: boolean;
  wifi?: boolean;
  batteryHealth?: number;
}

export interface ProductSpecs {
  brand?: string;
  model?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface Category {
  name: string;
  slug: string;
  count: number;
  icon: string;
}

export interface ProductsData {
  products: Product[];
  meta: {
    totalProducts: number;
    categories: number;
    generatedAt: string;
    source: string;
  };
}
