'use client';

/**
 * Stable import path for the template registry.
 *
 * Map is auto-generated — do not add imports here.
 *
 * Thêm template (file: hoặc github:):
 * 1. Khai báo dependency `@eventlab/template-<id>` trên host `package.json`
 * 2. `npm install` (repo phải có `eventlab.template.json` với `id` = Nest slug)
 * 3. `predev` / `prebuild` chạy codegen → cập nhật `template-registry.generated.tsx`
 */
export {
  TEMPLATE_REGISTRY,
  resolveTemplate,
  type TemplateComponentProps,
} from './template-registry.generated';
