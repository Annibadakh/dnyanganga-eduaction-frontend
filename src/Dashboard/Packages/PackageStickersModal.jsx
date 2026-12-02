import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import api from "../../Api";
import { useToast } from "../../useToast";
import Button from "../Generic/Button";
import { Input, Select } from "../Generic/FormControls";
import { apiMessage, loadPackageStandards } from "./packageUtils";
import { PAGE_SIZES, QR_MIN_CM, QR_MAX_CM, MAX_STICKERS, stickerLayout, stickerParts } from "./stickerLayout";

// Admin / logistics: print QR stickers for book packages. Each sticker is a square of the chosen
// QR size: QR code, then standard + group / medium, then the unique code. stickerLayout works
// out how many fit on the chosen page (default 4 cm on A4 = 28 per page, 4 x 7).
// Opened as a pop-up from Challan Management (button next to "Create Challan").
// Codes come from the server (unique, never stored); a code enters the system only when it
// is scanned into a challan.
const MAX_PAGES = 50;

const branchWord = (standard) => (standard?.branchType === "MEDIUM" ? "Medium" : "Group");

const buildStickerPdf = async ({ standard, branch, stickers, layout }) => {
  const { page, size, cols, perPage, x0, y0 } = layout;
  const parts = stickerParts(size);
  // compress: keeps a 50-page sheet small enough to download on a phone
  const pdf = new jsPDF({
    orientation: page.w > page.h ? "l" : "p",
    unit: "mm",
    format: [page.w, page.h],
    compress: true,
  });
  const qrPx = Math.max(240, Math.ceil(parts.qr * 12)); // about 300 dpi
  // Standard code and group / medium on one line ("Common" for a common package)
  const stdLine = `${standard.normalizeName || standard.name} - ${branch || "Common"}`;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(parts.fontPt);
  // smaller font when the line is wider than the sticker
  const stdPt = Math.min(parts.fontPt, (parts.fontPt * parts.inner) / pdf.getTextWidth(stdLine));

  for (let i = 0; i < stickers.length; i += 1) {
    const onPage = i % perPage;
    if (i > 0 && onPage === 0) pdf.addPage([page.w, page.h], page.w > page.h ? "l" : "p");
    const x = x0 + (onPage % cols) * size;
    const y = y0 + Math.floor(onPage / cols) * size;
    const cx = x + size / 2;

    // cut line (not when the sticker is the whole page)
    if (perPage > 1) {
      pdf.setDrawColor(190);
      pdf.setLineWidth(0.2);
      pdf.rect(x, y, size, size);
    }

    const qr = await QRCode.toDataURL(stickers[i].qr, { margin: 0, errorCorrectionLevel: "M", width: qrPx });
    pdf.addImage(qr, "PNG", x + parts.qrX, y + parts.qrY, parts.qr, parts.qr, undefined, "FAST");

    pdf.setTextColor(20);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(stdPt);
    pdf.text(stdLine, cx, y + parts.line1Y, { align: "center" });

    pdf.setFont("courier", "bold");
    pdf.setFontSize(parts.fontPt);
    pdf.text(stickers[i].displayCode, cx, y + parts.line2Y, { align: "center" });
  }
  return pdf;
};

// Pop-up opened from Challan Management (head office only)
const PackageStickersModal = ({ onClose }) => {
  const { successToast, errorToast } = useToast();
  const [standards, setStandards] = useState([]);
  const [standardId, setStandardId] = useState("");
  const [branch, setBranch] = useState("");
  const [sheets, setSheets] = useState(1);
  const [qrCm, setQrCm] = useState("4");
  const [pageSize, setPageSize] = useState("A4");
  const [customW, setCustomW] = useState("");
  const [customH, setCustomH] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadPackageStandards()
      .then(setStandards)
      .catch((e) => errorToast(apiMessage(e, "Couldn't load standards")));
  }, [errorToast]);

  // Esc closes (not while the PDF is being made)
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const standard = standards.find((s) => String(s.id) === String(standardId));
  const layout = stickerLayout({ qrCm, pageSize, customWcm: customW, customHcm: customH });
  const pages = Number(sheets);
  const total = layout.error ? 0 : (Number.isInteger(pages) && pages > 0 ? pages : 0) * layout.perPage;
  // Custom page left empty: ask for it only after something is typed or on download
  const pageBlank = pageSize === "CUSTOM" && !customW && !customH;

  const generate = async (e) => {
    e.preventDefault();
    if (!standard) return errorToast("Select a standard");
    if (standard.packageType === "BRANCH" && !branch) return errorToast(`Select the ${branchWord(standard).toLowerCase()}`);
    if (layout.error) return errorToast(layout.error);
    const n = Number(sheets);
    if (!Number.isInteger(n) || n < 1 || n > MAX_PAGES) return errorToast(`Pages must be between 1 and ${MAX_PAGES}`);
    if (n * layout.perPage > MAX_STICKERS) {
      return errorToast(`At most ${MAX_STICKERS} stickers at a time (${layout.perPage} per page × ${n} pages = ${n * layout.perPage})`);
    }

    setBusy(true);
    try {
      const res = await api.post("/packages/codes", {
        standardId: standard.id,
        branch: standard.packageType === "BRANCH" ? branch : null,
        count: n * layout.perPage,
      });
      const pdf = await buildStickerPdf({ standard: res.data.standard, branch: res.data.branch, stickers: res.data.stickers, layout });
      const name = `stickers_${standard.normalizeName}_${res.data.branch || "common"}_${res.data.stickers[0].code}.pdf`;
      pdf.save(name.replace(/[^\w.-]+/g, "_"));
      successToast(`${res.data.stickers.length} ${res.data.stickers.length === 1 ? "sticker" : "stickers"} ready`);
    } catch (err) {
      errorToast(apiMessage(err, "Couldn't create the stickers"));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sticker-title"
        className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-primary text-white py-3 px-4 rounded-t-lg flex items-center justify-between">
          <h2 id="sticker-title" className="text-lg font-bold">
            Package Stickers
          </h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="disabled:opacity-50">
            <X size={22} />
          </button>
        </div>

        <form onSubmit={generate} noValidate className="p-4 overflow-y-auto space-y-4">
          <p className="text-sm text-gray-600">
            Every sticker has a new unique code — print, stick one on each book package, then scan them while
            creating the challan.
          </p>

          <Select
            label="Standard"
            required
            value={standardId}
            onChange={(e) => {
              setStandardId(e.target.value);
              setBranch("");
            }}
            placeholder="Select standard"
            options={standards.map((s) => ({ value: s.id, label: `${s.normalizeName} (${s.name})` }))}
            hint={standards.length === 0 ? "No standard has a book package yet. Set the package type in Standard management." : undefined}
          />

          {standard?.packageType === "BRANCH" && (
            <Select
              label={branchWord(standard)}
              required
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder={`Select ${branchWord(standard).toLowerCase()}`}
              options={standard.branches}
            />
          )}
          {standard?.packageType === "COMMON" && (
            <p className="text-sm text-green-700">Common package: one package for every group / medium of {standard.name}.</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="QR size (cm)"
              required
              type="number"
              inputMode="decimal"
              min={QR_MIN_CM}
              max={QR_MAX_CM}
              step="0.1"
              value={qrCm}
              onChange={(e) => setQrCm(e.target.value)}
              error={layout.field === "qr" ? layout.error : undefined}
              hint="Whole square sticker: QR, standard / group and code"
            />
            <Select
              label="Page size"
              required
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value)}
              options={PAGE_SIZES.map(({ value, label }) => ({ value, label }))}
              error={layout.field === "page" && pageSize !== "CUSTOM" ? layout.error : undefined}
            />
          </div>

          {pageSize === "CUSTOM" && (
            <div>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Page width (cm)"
                  required
                  type="number"
                  inputMode="decimal"
                  min={0.1}
                  step="0.1"
                  value={customW}
                  onChange={(e) => setCustomW(e.target.value)}
                  error={layout.field === "page" && !pageBlank ? " " : undefined}
                />
                <Input
                  label="Page height (cm)"
                  required
                  type="number"
                  inputMode="decimal"
                  min={0.1}
                  step="0.1"
                  value={customH}
                  onChange={(e) => setCustomH(e.target.value)}
                  error={layout.field === "page" && !pageBlank ? " " : undefined}
                />
              </div>
              {layout.field === "page" && !pageBlank && <p className="text-red-500 text-xs mt-1">{layout.error}</p>}
            </div>
          )}

          {!layout.error && (
            <div className="rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-gray-700">
              <span className="font-semibold text-primary">{layout.perPage}</span>{" "}
              {layout.perPage === 1 ? "sticker" : "stickers"} per page
              {layout.perPage > 1 && ` (${layout.cols} across × ${layout.rows} down)`}
            </div>
          )}

          <Input
            label="Number of pages"
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_PAGES}
            value={sheets}
            onChange={(e) => setSheets(e.target.value)}
            error={total > MAX_STICKERS ? `At most ${MAX_STICKERS} stickers at a time` : undefined}
            hint={layout.error ? undefined : `${total} ${total === 1 ? "sticker" : "stickers"}`}
          />

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Download Sticker PDF
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default PackageStickersModal;
