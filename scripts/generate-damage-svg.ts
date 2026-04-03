/**
 * Damage Diagram SVG Generator
 *
 * Creates SVG damage diagrams ONLY for products with real photos (hasRealPhoto=true).
 * Uses TypeScript template literals for SVG generation (NOT svgwrite -- that's Python).
 *
 * SVG template types: phone, laptop, tv, tool, default
 * Places colored markers for each defect from parsedDefects.
 *
 * Usage:
 *   npm run gen-damage              # All products with real photos
 *   npm run gen-damage -- --limit 5 # First 5
 *
 * No API key needed -- this is pure local generation.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Product, ProductsData } from '../src/types/product';

// --- Configuration ---
const ROOT = path.resolve(__dirname, '..');
const PRODUCTS_JSON = path.join(ROOT, 'src/data/products.json');
const OUTPUT_DIR = path.join(ROOT, 'public/images/damage');

// --- Category to template mapping ---
const templateMap: Record<string, TemplateType> = {
  'Сотовые телефоны': 'phone',
  'Умные часы и браслеты': 'phone',
  'Ноутбуки': 'laptop',
  'Телевизоры': 'tv',
  'Мониторы': 'tv',
  'Проекторы': 'tv',
  'Электроинструмент': 'tool',
  'Бензоинструмент': 'tool',
  'Ручной инструмент': 'tool',
  'Строительный инструмент': 'tool',
  'Пневмоинструмент': 'tool',
  'Сварочное оборудование': 'tool',
};

type TemplateType = 'phone' | 'laptop' | 'tv' | 'tool' | 'default';

function getTemplateType(category: string): TemplateType {
  return templateMap[category] ?? 'default';
}

// --- Defect types and colors ---
interface DefectMarker {
  type: 'scratch' | 'chip' | 'wear' | 'crack' | 'dent' | 'malfunction' | 'battery';
  label: string;
  color: string;
  icon: string; // SVG path data for marker icon
}

const defectTypeMap: Record<string, DefectMarker> = {
  'царапины': {
    type: 'scratch',
    label: 'Царапины',
    color: '#FFA500',
    icon: 'M-4,-4 L4,4 M-4,4 L4,-4', // X mark
  },
  'потёртости': {
    type: 'wear',
    label: 'Потёртости',
    color: '#FFD700',
    icon: 'M-4,0 A4,4 0 1,1 4,0 A4,4 0 1,1 -4,0', // Circle
  },
  'сколы': {
    type: 'chip',
    label: 'Сколы',
    color: '#FF0000',
    icon: 'M0,-5 L3,4 L-5,-1 L5,-1 L-3,4 Z', // Star
  },
  'трещины': {
    type: 'crack',
    label: 'Трещины',
    color: '#DC143C',
    icon: 'M-4,-4 L0,0 L-2,4 M0,0 L4,2', // Lightning
  },
  'вмятины': {
    type: 'dent',
    label: 'Вмятины',
    color: '#8B4513',
    icon: 'M-4,-2 Q0,4 4,-2', // Dent curve
  },
  'неисправность': {
    type: 'malfunction',
    label: 'Неисправность',
    color: '#FF1493',
    icon: 'M-3,-5 L-3,2 L3,2 L3,-5 M-1,2 L-1,5 M1,2 L1,5', // Warning
  },
  'снижена ёмкость АКБ': {
    type: 'battery',
    label: 'Батарея изношена',
    color: '#FF6347',
    icon: 'M-3,-4 L-3,3 L3,3 L3,-4 M-1,-4 L-1,-6 L1,-6 L1,-4', // Battery icon
  },
};

function getDefectMarker(defect: string): DefectMarker | null {
  return defectTypeMap[defect] ?? null;
}

// --- Marker placement positions per template ---
// Each template has predefined "zones" where defects are shown
interface MarkerPosition {
  x: number;
  y: number;
  labelAnchor: 'start' | 'end';
}

const markerPositions: Record<TemplateType, MarkerPosition[]> = {
  phone: [
    { x: 120, y: 80, labelAnchor: 'start' },    // Top area (screen)
    { x: 60, y: 180, labelAnchor: 'start' },     // Left side
    { x: 180, y: 180, labelAnchor: 'end' },      // Right side
    { x: 120, y: 300, labelAnchor: 'start' },    // Bottom area
    { x: 120, y: 140, labelAnchor: 'start' },    // Center screen
    { x: 70, y: 250, labelAnchor: 'start' },     // Lower left
    { x: 170, y: 100, labelAnchor: 'end' },      // Upper right
  ],
  laptop: [
    { x: 200, y: 60, labelAnchor: 'start' },     // Screen top
    { x: 80, y: 130, labelAnchor: 'start' },      // Screen left
    { x: 320, y: 130, labelAnchor: 'end' },       // Screen right
    { x: 200, y: 240, labelAnchor: 'start' },     // Keyboard center
    { x: 100, y: 280, labelAnchor: 'start' },     // Trackpad area
    { x: 300, y: 280, labelAnchor: 'end' },       // Right palm rest
    { x: 200, y: 310, labelAnchor: 'start' },     // Front edge
  ],
  tv: [
    { x: 200, y: 60, labelAnchor: 'start' },     // Top bezel
    { x: 60, y: 150, labelAnchor: 'start' },      // Left bezel
    { x: 340, y: 150, labelAnchor: 'end' },       // Right bezel
    { x: 200, y: 260, labelAnchor: 'start' },     // Bottom bezel
    { x: 200, y: 150, labelAnchor: 'start' },     // Screen center
    { x: 120, y: 100, labelAnchor: 'start' },     // Upper left
    { x: 280, y: 200, labelAnchor: 'end' },       // Lower right
  ],
  tool: [
    { x: 120, y: 60, labelAnchor: 'start' },     // Top/head
    { x: 60, y: 160, labelAnchor: 'start' },      // Left body
    { x: 180, y: 160, labelAnchor: 'end' },       // Right body
    { x: 120, y: 260, labelAnchor: 'start' },     // Handle bottom
    { x: 120, y: 120, labelAnchor: 'start' },     // Body center
    { x: 80, y: 220, labelAnchor: 'start' },      // Handle left
    { x: 160, y: 100, labelAnchor: 'end' },       // Upper right
  ],
  default: [
    { x: 150, y: 60, labelAnchor: 'start' },     // Top center
    { x: 60, y: 150, labelAnchor: 'start' },      // Left
    { x: 240, y: 150, labelAnchor: 'end' },       // Right
    { x: 150, y: 240, labelAnchor: 'start' },     // Bottom center
    { x: 150, y: 150, labelAnchor: 'start' },     // Center
    { x: 100, y: 200, labelAnchor: 'start' },     // Lower left
    { x: 200, y: 100, labelAnchor: 'end' },       // Upper right
  ],
};

// ============================================================
// SVG Templates as TypeScript template literals
// ============================================================

function phoneTemplate(): string {
  return `
    <!-- Phone outline - front view -->
    <rect x="60" y="30" width="120" height="250" rx="18" ry="18"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Screen -->
    <rect x="68" y="55" width="104" height="195" rx="4" ry="4"
          fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
    <!-- Notch -->
    <rect x="95" y="35" width="50" height="6" rx="3" ry="3"
          fill="#E2E8F0"/>
    <!-- Home indicator -->
    <rect x="100" y="258" width="40" height="4" rx="2" ry="2"
          fill="#E2E8F0"/>
    <!-- Side buttons -->
    <rect x="56" y="90" width="4" height="25" rx="2" fill="#CBD5E1"/>
    <rect x="56" y="130" width="4" height="40" rx="2" fill="#CBD5E1"/>
    <rect x="180" y="110" width="4" height="35" rx="2" fill="#CBD5E1"/>
  `;
}

function laptopTemplate(): string {
  return `
    <!-- Laptop screen (lid) -->
    <path d="M50,20 L350,20 L340,180 L60,180 Z"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Screen area -->
    <rect x="70" y="30" width="260" height="140" rx="4" ry="4"
          fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
    <!-- Hinge -->
    <rect x="50" y="180" width="300" height="6" rx="2" ry="2"
          fill="#CBD5E1"/>
    <!-- Keyboard base -->
    <path d="M40,186 L360,186 L370,320 L30,320 Z"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Keyboard area -->
    <rect x="70" y="200" width="260" height="70" rx="4" ry="4"
          fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
    <!-- Trackpad -->
    <rect x="150" y="280" width="100" height="25" rx="4" ry="4"
          fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
  `;
}

function tvTemplate(): string {
  return `
    <!-- TV outer frame -->
    <rect x="30" y="30" width="340" height="220" rx="8" ry="8"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Screen -->
    <rect x="42" y="42" width="316" height="196" rx="2" ry="2"
          fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
    <!-- Stand -->
    <rect x="165" y="250" width="70" height="8" rx="2" ry="2"
          fill="#CBD5E1"/>
    <rect x="130" y="258" width="140" height="6" rx="3" ry="3"
          fill="#CBD5E1"/>
    <!-- Brand area -->
    <circle cx="200" cy="257" r="3" fill="#E2E8F0"/>
  `;
}

function toolTemplate(): string {
  return `
    <!-- Tool body (generic power tool shape) -->
    <!-- Motor housing -->
    <ellipse cx="120" cy="80" rx="50" ry="35"
             fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Body -->
    <rect x="85" y="100" width="70" height="80" rx="6" ry="6"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Grip/handle -->
    <path d="M95,180 L85,280 Q85,295 100,295 L140,295 Q155,295 155,280 L145,180"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Trigger -->
    <path d="M105,200 Q115,220 110,230"
          fill="none" stroke="#E2E8F0" stroke-width="1.5"/>
    <!-- Chuck/bit area -->
    <rect x="110" y="40" width="20" height="25" rx="3" ry="3"
          fill="none" stroke="#CBD5E1" stroke-width="1.5"/>
  `;
}

function defaultTemplate(): string {
  return `
    <!-- Generic product outline -->
    <rect x="30" y="30" width="240" height="240" rx="16" ry="16"
          fill="none" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Inner area -->
    <rect x="50" y="50" width="200" height="200" rx="8" ry="8"
          fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
    <!-- Center icon placeholder -->
    <circle cx="150" cy="150" r="30" fill="none" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="5,5"/>
    <text x="150" y="155" text-anchor="middle" fill="#CBD5E1" font-size="12" font-family="Arial, sans-serif">?</text>
  `;
}

const templates: Record<TemplateType, () => string> = {
  phone: phoneTemplate,
  laptop: laptopTemplate,
  tv: tvTemplate,
  tool: toolTemplate,
  default: defaultTemplate,
};

// Template viewport sizes
const viewportSizes: Record<TemplateType, { width: number; height: number }> = {
  phone: { width: 240, height: 310 },
  laptop: { width: 400, height: 340 },
  tv: { width: 400, height: 290 },
  tool: { width: 240, height: 320 },
  default: { width: 300, height: 300 },
};

// --- Generate marker SVG ---
function generateMarkerSvg(
  marker: DefectMarker,
  position: MarkerPosition,
  index: number,
): string {
  const { x, y, labelAnchor } = position;
  const labelX = labelAnchor === 'start' ? x + 16 : x - 16;
  const labelY = y + 4;

  return `
    <!-- Defect ${index + 1}: ${marker.label} -->
    <g class="damage-marker" data-type="${marker.type}" data-label="${marker.label}">
      <!-- Pulse animation ring -->
      <circle cx="${x}" cy="${y}" r="10" fill="${marker.color}" opacity="0.2">
        <animate attributeName="r" values="10;16;10" dur="2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.2;0.05;0.2" dur="2s" repeatCount="indefinite"/>
      </circle>
      <!-- Marker circle -->
      <circle cx="${x}" cy="${y}" r="10" fill="${marker.color}" opacity="0.9"
              stroke="white" stroke-width="2"/>
      <!-- Marker icon -->
      <g transform="translate(${x}, ${y})">
        <path d="${marker.icon}" stroke="white" stroke-width="1.5" fill="none"/>
      </g>
      <!-- Label -->
      <text x="${labelX}" y="${labelY}" text-anchor="${labelAnchor}"
            fill="#374151" font-size="11" font-family="Inter, Arial, sans-serif"
            font-weight="500">
        ${marker.label}
      </text>
      <!-- Connecting line -->
      <line x1="${x + (labelAnchor === 'start' ? 10 : -10)}" y1="${y}"
            x2="${labelX + (labelAnchor === 'start' ? -2 : 2)}" y2="${labelY - 4}"
            stroke="${marker.color}" stroke-width="1" opacity="0.5" stroke-dasharray="3,3"/>
    </g>
  `;
}

// --- Legend ---
function generateLegend(markers: DefectMarker[], yOffset: number): string {
  const items = markers.map((m, i) => {
    const y = yOffset + i * 20;
    return `
      <circle cx="20" cy="${y}" r="5" fill="${m.color}"/>
      <text x="32" y="${y + 4}" fill="#6B7280" font-size="10" font-family="Inter, Arial, sans-serif">
        ${m.label}
      </text>
    `;
  });

  return `
    <g class="damage-legend">
      <text x="10" y="${yOffset - 12}" fill="#374151" font-size="11" font-weight="600"
            font-family="Inter, Arial, sans-serif">
        Обнаруженные дефекты:
      </text>
      ${items.join('')}
    </g>
  `;
}

// --- Generate full SVG for a product ---
function generateDamageSvg(product: Product): string {
  const templateType = getTemplateType(product.category);
  const templateFn = templates[templateType];
  const viewport = viewportSizes[templateType];
  const positions = markerPositions[templateType];

  // Get defect markers
  const defectMarkers: DefectMarker[] = [];
  for (const defect of product.parsedDefects) {
    const marker = getDefectMarker(defect);
    if (marker) {
      defectMarkers.push(marker);
    }
  }

  // Place markers at predefined positions
  const markersSvg = defectMarkers
    .slice(0, positions.length) // Don't exceed available positions
    .map((marker, i) => generateMarkerSvg(marker, positions[i], i))
    .join('');

  // Legend below the template
  const legendY = viewport.height + 20;
  const legendSvg = defectMarkers.length > 0 ? generateLegend(defectMarkers, legendY) : '';

  // Total SVG height includes legend
  const totalHeight = legendY + defectMarkers.length * 20 + 20;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewport.width} ${totalHeight}"
     width="${viewport.width}" height="${totalHeight}"
     role="img" aria-label="Схема повреждений: ${product.name}">
  <title>Схема повреждений: ${product.name}</title>
  <desc>Визуальная схема обнаруженных дефектов товара ${product.name}. Дефекты: ${product.parsedDefects.join(', ') || 'не обнаружены'}.</desc>

  <style>
    .damage-marker { cursor: pointer; }
    .damage-marker:hover circle { opacity: 1; }
    .damage-marker:hover text { font-weight: 700; }
  </style>

  <!-- Background -->
  <rect width="${viewport.width}" height="${totalHeight}" fill="white" rx="8"/>

  <!-- Product name -->
  <text x="${viewport.width / 2}" y="18" text-anchor="middle" fill="#1F2937"
        font-size="12" font-weight="600" font-family="Inter, Arial, sans-serif">
    ${escapeXml(product.name)}
  </text>

  <!-- Device outline -->
  <g transform="translate(0, 0)">
    ${templateFn()}
  </g>

  <!-- Damage markers -->
  ${markersSvg}

  <!-- Legend -->
  ${legendSvg}
</svg>`;
}

// --- XML escaping ---
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// --- CLI argument parsing ---
function parseArgs(): { limit: number | null } {
  const args = process.argv.slice(2);
  let limit: number | null = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--limit' && args[i + 1]) {
      limit = parseInt(args[i + 1], 10);
      i++;
    }
  }

  return { limit };
}

// --- Main ---
function main(): void {
  const { limit } = parseArgs();

  // Load products
  console.log('Loading products...');
  const data: ProductsData = JSON.parse(fs.readFileSync(PRODUCTS_JSON, 'utf-8'));

  // Filter to products with real photos only
  let products = data.products.filter((p) => p.hasRealPhoto);
  console.log(`Products with real photos: ${products.length}`);

  // Apply limit
  if (limit !== null && limit > 0) {
    products = products.slice(0, limit);
    console.log(`Limited to ${limit} products`);
  }

  if (products.length === 0) {
    console.log('No products with real photos found. Nothing to generate.');
    return;
  }

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log(`\nGenerating damage SVGs for ${products.length} products...\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const product of products) {
    try {
      const svg = generateDamageSvg(product);
      const outputPath = path.join(OUTPUT_DIR, `${product.sku}_damage.svg`);
      fs.writeFileSync(outputPath, svg, 'utf-8');

      // Update product data
      product.damageImage = `/images/damage/${product.sku}_damage.svg`;
      product.hasDamageReport = true;

      console.log(`  [${product.sku}] ${product.name} - ${product.parsedDefects.length} defects`);
      successCount++;
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`  [${product.sku}] ERROR: ${errMsg}`);
      errorCount++;
    }
  }

  // Save updated products.json
  console.log('\nSaving updated products.json...');
  data.meta.generatedAt = new Date().toISOString();
  fs.writeFileSync(PRODUCTS_JSON, JSON.stringify(data, null, 2), 'utf-8');

  // Summary
  console.log('\n========================================');
  console.log(`  Damage SVG generation complete!`);
  console.log(`  Success: ${successCount}`);
  console.log(`  Errors:  ${errorCount}`);
  console.log(`  Output:  ${OUTPUT_DIR}`);
  console.log('========================================');
}

main();
