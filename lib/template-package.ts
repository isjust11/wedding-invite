import fs from 'node:fs';
import path from 'node:path';

type Json = Record<string, unknown>;

/**
 * Template packages live in the host node_modules, the monorepo root node_modules
 * (github: installs are hoisted there) or a sibling `file:` folder.
 */
export function templatePackageDir(slug: string): string | null {
  const name = `@eventlab/template-${slug}`;
  const candidates = [
    path.join(process.cwd(), 'node_modules', name),
    path.join(process.cwd(), '..', 'node_modules', name),
    path.join(process.cwd(), '..', slug),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
  }
  return null;
}

export function readTemplateJson<T = Json>(slug: string, file: string): T | null {
  const dir = templatePackageDir(slug);
  if (!dir) return null;
  try {
    const target = path.join(dir, file);
    if (!fs.existsSync(target)) return null;
    return JSON.parse(fs.readFileSync(target, 'utf8')) as T;
  } catch {
    return null;
  }
}

function placeholderDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 60);
  date.setHours(17, 30, 0, 0);
  return date.toISOString();
}

function placeholderDateDisplay(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

/** Demo values for well-known slot keys when a package ships no sample.json. */
function placeholders(): Json {
  const eventDate = placeholderDate();
  return {
    brideName: 'Ngọc Ánh',
    groomName: 'Trung Hiếu',
    eventDate,
    eventDateDisplay: placeholderDateDisplay(eventDate),
    city: 'TP. Hồ Chí Minh',
    venue: 'Nhà hàng tiệc cưới Forever',
    address: '123 Nguyễn Huệ, Quận 1',
    hosts: 'Gia đình hai họ Nguyễn & Trần',
    quote: 'Hai trái tim, một lời hứa, trọn đời bên nhau.',
    greeting: 'Trân trọng kính mời',
    welcomeLines: [
      'Trân trọng kính mời bạn',
      'đến chung vui cùng gia đình chúng tôi',
      'trong ngày trọng đại này.',
    ],
    scheduleIntro: 'Lịch trình ngày cưới',
    schedule: [
      { time: '17:30', title: 'Đón khách', description: 'Chụp ảnh lưu niệm cùng cô dâu chú rể' },
      { time: '18:30', title: 'Làm lễ', description: 'Nghi thức thành hôn' },
      { time: '19:00', title: 'Khai tiệc', description: 'Cùng nâng ly chúc mừng' },
    ],
    footerMessage: 'Rất hân hạnh được đón tiếp!',
    locale: 'vi-VN',
  };
}

/**
 * Sample data for a package: sample.json, else admin-style slot values,
 * else placeholders for the keys declared in a JSON-schema slots file.
 */
export function templateSample(slug: string): Json | null {
  const sample = readTemplateJson(slug, 'sample.json');
  if (sample) return sample;

  const schema = readTemplateJson(slug, 'slots.schema.json');
  if (!schema) return null;

  const out: Json = {};
  const known = placeholders();

  if (schema.data && typeof schema.data === 'object' && !Array.isArray(schema.data)) {
    for (const [key, raw] of Object.entries(schema.data as Json)) {
      if (!raw || typeof raw !== 'object') continue;
      const field = raw as { value?: unknown; defaul?: unknown };
      const value = field.value !== undefined ? field.value : field.defaul;
      if (value !== undefined && value !== '') out[key] = value;
      else if (key in known) out[key] = known[key];
    }
    return out;
  }

  const properties = (schema.properties ?? {}) as Record<string, { default?: unknown; examples?: unknown[] }>;
  for (const [key, prop] of Object.entries(properties)) {
    if (prop?.default !== undefined) out[key] = prop.default;
    else if (Array.isArray(prop?.examples) && prop.examples.length) out[key] = prop.examples[0];
    else if (key in known) out[key] = known[key];
  }
  return out;
}
