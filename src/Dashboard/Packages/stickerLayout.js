// Package sticker layout (sizes in mm). Pure functions: used by the sticker pop-up to show
// how many stickers fit on a page and to draw the PDF.
//
// One sticker is a square of the chosen size, containing (top to bottom):
//   QR code
//   standard code and group / medium, one line
//   unique code, one line

export const PAGE_SIZES = [
  { value: "A4", label: "A4 (21 × 29.7 cm)", w: 210, h: 297 },
  { value: "A5", label: "A5 (14.8 × 21 cm)", w: 148, h: 210 },
  { value: "A3", label: "A3 (29.7 × 42 cm)", w: 297, h: 420 },
  { value: "CUSTOM", label: "Custom size" },
];

export const QR_MIN_CM = 2; // smaller: the QR and the code text get too small to scan / read
export const QR_MAX_CM = 20;
export const PAGE_MAX_CM = 100;
export const MAX_STICKERS = 1000; // per download (the server makes at most this many codes)

const MAX_MARGIN = 8;
const EPS = 1e-6;
const PT = 25.4 / 72; // mm per point
const COURIER_EM = 0.6; // every Courier character is 0.6 em wide
export const CODE_CHARS = 14; // XXXX-XXXX-XXXX

const num = (v) => (String(v ?? "").trim() === "" ? NaN : Number(v));

// Inside one sticker of size s (mm), relative to its top-left corner.
// The code line is as large as fits the width; the standard line uses the same size
// (the PDF shrinks it further when the standard + group text is longer).
export const stickerParts = (s) => {
  const pad = s * 0.05;
  const inner = s - 2 * pad;
  const fontPt = inner / (CODE_CHARS * COURIER_EM * PT); // code line fills the inner width
  const lineH = fontPt * PT * 1.15;
  const gap = s * 0.02;
  const qr = inner - 2 * lineH - gap;
  return {
    pad,
    inner,
    fontPt,
    qr,
    qrX: (s - qr) / 2,
    qrY: pad,
    // text baselines (descenders stay inside the sticker)
    line1Y: pad + qr + gap + lineH * 0.85,
    line2Y: pad + qr + gap + lineH * 1.85,
  };
};

// Page size in mm, or null when the custom size isn't filled in yet
export const pageSizeMm = (pageSize, customWcm, customHcm) => {
  const preset = PAGE_SIZES.find((p) => p.value === pageSize && p.w);
  if (preset) return { w: preset.w, h: preset.h };
  const w = num(customWcm);
  const h = num(customHcm);
  return Number.isFinite(w) && Number.isFinite(h) ? { w: w * 10, h: h * 10 } : null;
};

// → { error, field } or { page, size, cols, rows, perPage, x0, y0 }
export const stickerLayout = ({ qrCm, pageSize, customWcm, customHcm }) => {
  const sizeCm = num(qrCm);
  if (!Number.isFinite(sizeCm) || sizeCm < QR_MIN_CM || sizeCm > QR_MAX_CM) {
    return { error: `QR size must be from ${QR_MIN_CM} to ${QR_MAX_CM} cm`, field: "qr" };
  }
  const page = pageSizeMm(pageSize, customWcm, customHcm);
  if (!page || !(page.w > 0) || !(page.h > 0) || page.w > PAGE_MAX_CM * 10 || page.h > PAGE_MAX_CM * 10) {
    return { error: `Enter the page width and height (up to ${PAGE_MAX_CM} cm)`, field: "page" };
  }
  const size = sizeCm * 10;
  if (page.w + EPS < size || page.h + EPS < size) {
    return { error: `Page size must be at least the QR size (${sizeCm} × ${sizeCm} cm)`, field: "page" };
  }

  // Margin: 8 mm on normal pages, 3% of the shorter side on small label pages,
  // none when the page is exactly the sticker size
  const margin = Math.max(0, Math.min(MAX_MARGIN, Math.min(page.w, page.h) * 0.03, (page.w - size) / 2, (page.h - size) / 2));
  const cols = Math.max(1, Math.floor((page.w - 2 * margin + EPS) / size));
  const rows = Math.max(1, Math.floor((page.h - 2 * margin + EPS) / size));
  return {
    page,
    size,
    cols,
    rows,
    perPage: cols * rows,
    // grid in the middle of the page
    x0: (page.w - cols * size) / 2,
    y0: (page.h - rows * size) / 2,
  };
};
