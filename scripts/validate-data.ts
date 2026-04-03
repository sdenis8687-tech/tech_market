/**
 * Data Validation Script
 *
 * Validates products.json integrity:
 *   - Unique SKUs
 *   - Valid prices (positive numbers)
 *   - Valid condition grades
 *   - Image files exist on disk
 *   - Data completeness statistics
 *
 * Usage:
 *   npm run validate
 *
 * Exit code: 0 if valid, 1 if errors found
 */

import * as fs from 'fs';
import * as path from 'path';
import type { ConditionGrade, ProductsData } from '../src/types/product';

// --- Configuration ---
const ROOT = path.resolve(__dirname, '..');
const PRODUCTS_JSON = path.join(ROOT, 'src/data/products.json');

const VALID_GRADES: ConditionGrade[] = ['excellent', 'good', 'fair'];

// --- Types ---
interface ValidationIssue {
  level: 'error' | 'warning';
  sku: string;
  field: string;
  message: string;
}

// --- Main ---
function main(): void {
  console.log('Validating products.json...\n');

  // Check file exists
  if (!fs.existsSync(PRODUCTS_JSON)) {
    console.error(`ERROR: ${PRODUCTS_JSON} not found.`);
    console.error('Run "npm run parse-data" first.');
    process.exit(1);
  }

  const data: ProductsData = JSON.parse(fs.readFileSync(PRODUCTS_JSON, 'utf-8'));
  const { products, meta } = data;
  const issues: ValidationIssue[] = [];

  // --- 1. Validate meta ---
  console.log('1. Validating meta...');
  if (!meta.totalProducts || meta.totalProducts !== products.length) {
    issues.push({
      level: 'warning',
      sku: '-',
      field: 'meta.totalProducts',
      message: `Meta says ${meta.totalProducts} products, array has ${products.length}`,
    });
  }
  console.log(`   Total products in meta: ${meta.totalProducts}`);
  console.log(`   Actual products in array: ${products.length}`);
  console.log(`   Generated at: ${meta.generatedAt}`);

  // --- 2. Unique SKUs ---
  console.log('\n2. Checking unique SKUs...');
  const skuSet = new Set<string>();
  const duplicateSkus: string[] = [];
  for (const p of products) {
    if (skuSet.has(p.sku)) {
      duplicateSkus.push(p.sku);
      issues.push({
        level: 'error',
        sku: p.sku,
        field: 'sku',
        message: `Duplicate SKU: ${p.sku}`,
      });
    }
    skuSet.add(p.sku);
  }
  console.log(`   Unique SKUs: ${skuSet.size}`);
  if (duplicateSkus.length > 0) {
    console.log(`   DUPLICATES: ${duplicateSkus.join(', ')}`);
  }

  // --- 3. Validate individual products ---
  console.log('\n3. Validating products...');

  // Stats counters
  let withSpecs = 0;
  let withAiDescription = 0;
  let withEstimatedPrice = 0;
  let withSavings = 0;
  let withRealPhoto = 0;
  let withDamageReport = 0;
  let withDefects = 0;
  let mainImagesExist = 0;
  let mainImagesMissing = 0;
  let additionalImagesExist = 0;
  let additionalImagesMissing = 0;
  let damageImagesExist = 0;
  let damageImagesMissing = 0;

  const categoryStats = new Map<string, number>();
  const gradeStats: Record<string, number> = { excellent: 0, good: 0, fair: 0, invalid: 0 };

  for (const p of products) {
    // Name
    if (!p.name || p.name.trim() === '') {
      issues.push({ level: 'error', sku: p.sku, field: 'name', message: 'Empty product name' });
    }

    // Price
    if (typeof p.price !== 'number' || p.price <= 0 || !isFinite(p.price)) {
      issues.push({
        level: 'error',
        sku: p.sku,
        field: 'price',
        message: `Invalid price: ${p.price}`,
      });
    }

    // Category
    if (!p.category || p.category.trim() === '') {
      issues.push({ level: 'error', sku: p.sku, field: 'category', message: 'Missing category' });
    } else {
      categoryStats.set(p.category, (categoryStats.get(p.category) || 0) + 1);
    }

    // Condition grade
    if (!VALID_GRADES.includes(p.conditionGrade)) {
      gradeStats['invalid']++;
      issues.push({
        level: 'error',
        sku: p.sku,
        field: 'conditionGrade',
        message: `Invalid grade: ${p.conditionGrade}`,
      });
    } else {
      gradeStats[p.conditionGrade]++;
    }

    // AI-generated fields stats
    if (p.specs && Object.keys(p.specs).length > 0) withSpecs++;
    if (p.aiDescription) withAiDescription++;
    if (p.estimatedNewPrice && p.estimatedNewPrice > 0) withEstimatedPrice++;
    if (p.savingsPercent && p.savingsPercent > 0) withSavings++;
    if (p.parsedDefects && p.parsedDefects.length > 0) withDefects++;
    if (p.hasRealPhoto) withRealPhoto++;
    if (p.hasDamageReport) withDamageReport++;

    // Savings percent sanity check
    if (p.savingsPercent !== null && (p.savingsPercent < 0 || p.savingsPercent > 99)) {
      issues.push({
        level: 'warning',
        sku: p.sku,
        field: 'savingsPercent',
        message: `Unusual savings: ${p.savingsPercent}%`,
      });
    }

    // Check main image file on disk
    if (p.mainImage) {
      const imgPath = path.join(ROOT, 'public', p.mainImage);
      if (fs.existsSync(imgPath)) {
        mainImagesExist++;
      } else {
        mainImagesMissing++;
      }
    }

    // Check additional images
    for (const img of p.additionalImages) {
      const imgPath = path.join(ROOT, 'public', img);
      // Additional images may reference .webp but actual files could be other formats
      // Check for common variants
      const baseName = path.basename(img, path.extname(img));
      const dir = path.join(ROOT, 'public', path.dirname(img));
      let found = false;
      if (fs.existsSync(imgPath)) {
        found = true;
      } else if (fs.existsSync(dir)) {
        // Check for any extension variant
        const files = fs.readdirSync(dir);
        found = files.some((f) => f.startsWith(baseName + '.') || f.startsWith(baseName + '_'));
      }
      if (found) {
        additionalImagesExist++;
      } else {
        additionalImagesMissing++;
        issues.push({
          level: 'warning',
          sku: p.sku,
          field: 'additionalImages',
          message: `Missing file: ${img}`,
        });
      }
    }

    // Check damage image
    if (p.damageImage) {
      const imgPath = path.join(ROOT, 'public', p.damageImage);
      if (fs.existsSync(imgPath)) {
        damageImagesExist++;
      } else {
        damageImagesMissing++;
        issues.push({
          level: 'warning',
          sku: p.sku,
          field: 'damageImage',
          message: `Missing file: ${p.damageImage}`,
        });
      }
    }
  }

  // --- 4. Print statistics ---
  console.log('\n========================================');
  console.log('  DATA VALIDATION REPORT');
  console.log('========================================');

  console.log('\n--- General ---');
  console.log(`  Total products:     ${products.length}`);
  console.log(`  Categories:         ${categoryStats.size}`);
  console.log(`  Source:             ${meta.source}`);
  console.log(`  Last generated:     ${meta.generatedAt}`);

  console.log('\n--- Condition Grades ---');
  console.log(`  Excellent:          ${gradeStats['excellent']}`);
  console.log(`  Good:               ${gradeStats['good']}`);
  console.log(`  Fair:               ${gradeStats['fair']}`);
  if (gradeStats['invalid'] > 0) {
    console.log(`  Invalid:            ${gradeStats['invalid']}`);
  }

  console.log('\n--- AI Content ---');
  console.log(`  With specs:         ${withSpecs}/${products.length} (${pct(withSpecs, products.length)})`);
  console.log(`  With AI desc:       ${withAiDescription}/${products.length} (${pct(withAiDescription, products.length)})`);
  console.log(`  With est. price:    ${withEstimatedPrice}/${products.length} (${pct(withEstimatedPrice, products.length)})`);
  console.log(`  With savings %:     ${withSavings}/${products.length} (${pct(withSavings, products.length)})`);
  console.log(`  With defects:       ${withDefects}/${products.length} (${pct(withDefects, products.length)})`);

  console.log('\n--- Images ---');
  console.log(`  Main images found:  ${mainImagesExist}/${products.length}`);
  console.log(`  Main missing:       ${mainImagesMissing}`);
  console.log(`  Real photos:        ${withRealPhoto}`);
  console.log(`  Additional found:   ${additionalImagesExist}`);
  console.log(`  Additional missing: ${additionalImagesMissing}`);
  console.log(`  Damage reports:     ${withDamageReport}`);
  console.log(`  Damage SVGs found:  ${damageImagesExist}`);
  console.log(`  Damage SVGs missing:${damageImagesMissing}`);

  console.log('\n--- Categories ---');
  const sortedCats = Array.from(categoryStats.entries()).sort((a, b) => b[1] - a[1]);
  for (const [cat, count] of sortedCats) {
    console.log(`  ${cat}: ${count}`);
  }

  // --- 5. Print issues ---
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');

  if (errors.length > 0) {
    console.log(`\n--- ERRORS (${errors.length}) ---`);
    for (const issue of errors) {
      console.log(`  [ERROR] [${issue.sku}] ${issue.field}: ${issue.message}`);
    }
  }

  if (warnings.length > 0) {
    console.log(`\n--- WARNINGS (${warnings.length}) ---`);
    for (const issue of warnings.slice(0, 20)) {
      console.log(`  [WARN]  [${issue.sku}] ${issue.field}: ${issue.message}`);
    }
    if (warnings.length > 20) {
      console.log(`  ... and ${warnings.length - 20} more warnings`);
    }
  }

  // --- 6. Final verdict ---
  console.log('\n========================================');
  if (errors.length === 0) {
    console.log('  VALIDATION PASSED');
    console.log(`  ${warnings.length} warning(s)`);
  } else {
    console.log('  VALIDATION FAILED');
    console.log(`  ${errors.length} error(s), ${warnings.length} warning(s)`);
  }
  console.log('========================================');

  process.exit(errors.length > 0 ? 1 : 0);
}

function pct(value: number, total: number): string {
  if (total === 0) return '0%';
  return `${Math.round((value / total) * 100)}%`;
}

main();
