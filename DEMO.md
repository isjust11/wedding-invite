# Demo: EventLab API → Base host → template packages

## Kiến trúc (1 port, N repo)

```text
Admin FE (/manager/events)
      │  seed / CRUD / điền eventData (slots)
      ▼
codebase-admin (Nest)
      │  POST /events/demo/seed-wedding
      │  GET  /public/events/:slug  → { slug, templateId, title, data }
      ▼
wedding-invite (Next host, port 3000)
      │  GET /api/events/[slug]
      ▼
BaseTemplateHost → TEMPLATE_REGISTRY[templateId] → package default export(data)
```

`wedding-invite` **chỉ là host**. Design nằm ở package sibling:

| Folder | npm | Nest slug / registry |
|--------|-----|----------------------|
| `templates/wedding-basic` | `@eventlab/template-wedding-basic` | `wedding-basic` |
| `templates/wedding-invite2` | `@eventlab/template-wedding-invite2` | `wedding-invite2` |

Sau này clone GitHub vào `templates/<id>` rồi `file:../<id>` hoặc `"github:org/repo"` — xem [TEMPLATE-CONTRACT.md](../TEMPLATE-CONTRACT.md).

## Chạy end-to-end

### 1. Backend (codebase-admin)

```bash
cd codebase-admin
npm run start:dev
# mặc định http://localhost:3200
```

### 2. Admin FE (codebase_admin_fe)

```bash
cd codebase_admin_fe
# NEXT_PUBLIC_API_URL=http://localhost:3200
# NEXT_PUBLIC_REACT_TEMPLATE_HOST_URL=http://localhost:3000
npm run dev
```

Mở **`/manager/events`** → **Seed wedding demo**.

Tạo:

- Template `wedding-basic`, `wedding-invite2` (published)
- Events `minh-anh-hoang-nam`, `aidana-dias` → `wedding-basic`
- Event `ngoc-anh-tuan` → `wedding-invite2`

### 3. React host (một lệnh, một port)

```bash
cd templates
# wedding-invite/.env.local: EVENTLAB_API_URL=http://localhost:3200
npm install
npm run dev
```

| URL | Mô tả |
|-----|--------|
| `/demo` | List API + JSON + preview (đổi slug để thấy 2 template) |
| `/invite/minh-anh-hoang-nam` | `wedding-basic` |
| `/invite/aidana-dias` | `wedding-basic` |
| `/invite/ngoc-anh-tuan` | `wedding-invite2` |
| `/api/events` | Proxy → Nest `GET /public/events` |
| `/api/events/:slug` | Proxy → Nest `GET /public/events/:slug` |

Không chạy `next dev` trong `wedding-basic` / `wedding-invite2`.

## Env

| App | Biến | Ví dụ |
|-----|------|--------|
| wedding-invite | `EVENTLAB_API_URL` | `http://localhost:3200` |
| admin FE | `NEXT_PUBLIC_API_URL` | `http://localhost:3200` |
| admin FE | `NEXT_PUBLIC_REACT_TEMPLATE_HOST_URL` | `http://localhost:3000` |
| Nest | `REACT_TEMPLATE_HOST_URL` | `http://localhost:3000` |

## Files

| File | Vai trò |
|------|---------|
| `components/base/BaseTemplateHost.tsx` | Fetch API theo **event slug** |
| `components/base/template-registry.tsx` | `templateId` → package |
| `app/api/events/*` | Proxy EventLab public API |
| `../wedding-basic/slots.schema.json` | Contract `wedding-basic` |
| `../wedding-invite2/slots.schema.json` | Contract `wedding-invite2` |
| Nest `PublicEventsController` | Payload `{ slug, templateId, data }` |

## Thêm template từ GitHub

1. Clone repo (đủ `eventlab.template.json` + `src/index.tsx` + `slots.schema.json`) vào `templates/<id>`
2. Host: dependency `file:../<id>` (sau này `github:org/repo`) + `transpilePackages`
3. Một dòng `TEMPLATE_REGISTRY`
4. Nest: `slug` = `id` + `variablesSchema` + publish event
