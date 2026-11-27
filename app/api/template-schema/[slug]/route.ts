import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { templatePackageDir } from '@/lib/template-package';

type RouteContext = { params: Promise<{ slug: string }> };

function readJson(file: string): unknown | null {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function isAdminField(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const type = String((val as { type?: unknown }).type || '');
  return type.length > 0 && type === type.toUpperCase();
}

/** Map admin field type → lightweight JSON-schema-ish prop for the landing editor. */
function adminTypeToProp(field: Record<string, unknown>): Record<string, unknown> {
  const type = String(field.type || 'TEXT').toUpperCase();
  if (type === 'IMAGE') return { type: 'string', slot: 'image.field' };
  if (type === 'DATE') return { type: 'string', format: 'date-time', slot: 'datetime.field' };
  if (type === 'URL') return { type: 'string', slot: 'url.field' };
  if (type === 'TEXT_ARRAY') return { type: 'array', items: { type: 'string' }, slot: 'text.lines' };
  if (type === 'ARRAY') {
    const itemSchema = (field.itemSchema || {}) as Record<string, { type?: string }>;
    const properties: Record<string, unknown> = {};
    for (const [k, sub] of Object.entries(itemSchema)) {
      properties[k] = adminTypeToProp({ type: sub?.type || 'TEXT' });
    }
    return { type: 'array', slot: 'list.field', items: { type: 'object', properties } };
  }
  if (type === 'THEME') return { type: 'object', slot: 'theme.root' };
  return { type: 'string', slot: 'text.field' };
}

/**
 * Admin slots (`data`: type/labelVi/value/…) → { properties, required, sample }
 * Classic JSON Schema (`properties`) passes through; sample.json fills defaults.
 */
function normalizeSchema(
  schema: Record<string, unknown> | null,
  fileSample: Record<string, unknown>
): { properties: Record<string, unknown>; required: string[]; sample: Record<string, unknown> } | null {
  if (!schema) return null;

  const adminData =
    schema.data && typeof schema.data === 'object' && !Array.isArray(schema.data)
      ? (schema.data as Record<string, unknown>)
      : null;

  if (adminData) {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    const sample: Record<string, unknown> = {};
    for (const [key, raw] of Object.entries(adminData)) {
      if (!isAdminField(raw)) continue;
      if (raw.enabled === false) continue;
      if (raw.config && typeof raw.config === 'object') {
        const display = (raw.config as { display?: string }).display;
        if (display === '0' || display === 'false') continue;
      }
      properties[key] = adminTypeToProp(raw);
      const value = raw.value !== undefined ? raw.value : raw.defaul;
      if (value !== undefined) sample[key] = value;
      if (raw.required) required.push(key);
    }
    return { properties, required, sample: { ...sample, ...fileSample } };
  }

  if (schema.properties && typeof schema.properties === 'object') {
    return {
      properties: schema.properties as Record<string, unknown>,
      required: Array.isArray(schema.required) ? (schema.required as string[]) : [],
      sample: fileSample,
    };
  }

  return null;
}

/**
 * GET /api/template-schema/[slug]
 * Returns package slot contract + sample for the landing editor.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const dir = templatePackageDir(slug);
  if (!dir) {
    return NextResponse.json({ message: `Package for "${slug}" not found` }, { status: 404 });
  }

  const schema = readJson(path.join(dir, 'slots.schema.json')) as Record<string, unknown> | null;
  const fileSample =
    (readJson(path.join(dir, 'sample.json')) as Record<string, unknown> | null) ?? {};
  const normalized = normalizeSchema(schema, fileSample);

  if (!normalized || !Object.keys(normalized.properties).length) {
    return NextResponse.json(
      { message: `slots.schema.json missing or empty for "${slug}"` },
      { status: 404 }
    );
  }

  return NextResponse.json(normalized);
}
