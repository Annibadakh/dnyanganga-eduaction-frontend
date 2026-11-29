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

// Admin / logistics: print QR stickers for book packages — 20 per A4 page (4 x 5).
// Opened as a pop-up from Challan Management (button next to "Create Challan").
// Codes come from the server (unique, never stored); a code enters the system only when it
// is scanned into a challan.
const COLS = 4;
const ROWS = 5;
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 8;

const branchWord = (standard) => (standard?.branchType === "MEDIUM" ? "Medium" : "Group");

const buildStickerPdf = async ({ standard, branch, stickers }) => {
  // compress: keeps a 50-page sheet small enough to download on a phone
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  const cellW = (PAGE_W - MARGIN * 2) / COLS;
  const cellH = (PAGE_H - MARGIN * 2) / ROWS;
  const qrSize = 30;
  const typeText =
    standard.packageType === "COMMON" ? "Common package" : `${branchWord(standard)} wise package`;

  for (let i = 0; i < stickers.length; i += 1) {
    const onPage = i % (COLS * ROWS);
    if (i > 0 && onPage === 0) pdf.addPage();
    const x = MARGIN + (onPage % COLS) * cellW;
    const y = MARGIN + Math.floor(onPage / COLS) * cellH;
    const cx = x + cellW / 2;

    // cut line
    pdf.setDrawColor(190);
    pdf.setLineWidth(0.2);
    pdf.rect(x, y, cellW, cellH);

    pdf.setTextColor(20);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(`Std: ${standard.normalizeName || standard.name}`, cx, y + 6, { align: "center" });
    pdf.setFontSize(10);
    pdf.text(branch ? `${branchWord(standard)}: ${branch}` : "All groups / mediums", cx, y + 11, { align: "center" });
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(typeText, cx, y + 15.5, { align: "center" });

    const qr = await QRCode.toDataURL(stickers[i].qr, { margin: 0, errorCorrectionLevel: "M", width: 240 });
    pdf.addImage(qr, "PNG", cx - qrSize / 2, y + 18, qrSize, qrSize, undefined, "FAST");

    pdf.setFont("courier", "bold");
    pdf.setFontSize(11);
    pdf.text(stickers[i].displayCode, cx, y + 18 + qrSize + 5, { align: "center" });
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

  const generate = async (e) => {
    e.preventDefault();
    if (!standard) return errorToast("Select a standard");
    if (standard.packageType === "BRANCH" && !branch) return errorToast(`Select the ${branchWord(standard).toLowerCase()}`);
    const n = Number(sheets);
    if (!Number.isInteger(n) || n < 1 || n > 50) return errorToast("Pages must be between 1 and 50");

    setBusy(true);
    try {
      const res = await api.post("/packages/codes", {
        standardId: standard.id,
        branch: standard.packageType === "BRANCH" ? branch : null,
        sheets: n,
      });
      const pdf = await buildStickerPdf({ standard: res.data.standard, branch: res.data.branch, stickers: res.data.stickers });
      const name = `stickers_${standard.normalizeName}_${res.data.branch || "common"}_${res.data.stickers[0].code}.pdf`;
      pdf.save(name.replace(/[^\w.-]+/g, "_"));
      successToast(`${res.data.stickers.length} stickers ready`);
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
            Each A4 page has 20 QR stickers. Every sticker has a new unique code — print, stick one on each book
            package, then scan them while creating the challan.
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

          <Input
            label="Number of pages (20 stickers each)"
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={50}
            value={sheets}
            onChange={(e) => setSheets(e.target.value)}
            hint={`${(Number(sheets) || 0) * 20} stickers`}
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
