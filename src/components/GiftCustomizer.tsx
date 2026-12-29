"use client";

import React, { useState } from "react";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Gift,
  ImagePlus,
  Loader2,
  MapPin,
  Share2,
  ShoppingBag,
  Sparkles,
  Truck,
  Type,
  Wand2,
} from "lucide-react";
import { CatalogProduct } from "@/components/HomeCatalog";
import { GIFT_WRAP_PRICE_INR, useCart } from "@/lib/cart-context";
import { trackEvent } from "@/lib/analytics";

const FONT_OPTIONS = [
  { label: "Playfair Serif", value: "Georgia, serif" },
  { label: "Modern Sans", value: "system-ui, -apple-system, sans-serif" },
  { label: "Typewriter Mono", value: "Courier New, monospace" },
  { label: "Brush Script", value: "cursive" },
];

const TEXT_COLORS = [
  { name: "Charcoal", hex: "#1C1917" },
  { name: "Terracotta", hex: "#C2410C" },
  { name: "Snow White", hex: "#FFFFFF" },
  { name: "Royal Gold", hex: "#B45309" },
  { name: "Midnight Navy", hex: "#1E3A8A" },
];

const OCCASION_PRESETS = [
  {
    label: "Birthday Wish",
    name: "Happy Birthday, Priya!",
    quote: "May every sip & moment bring joy in 2026",
    card: "Wishing you an unforgettable birthday filled with laughter and warmth!",
  },
  {
    label: "Couple Milestone",
    name: "Aarav & Diya",
    quote: "Forever Begins Today • Est. 2026",
    card: "Here is to every adventure ahead of you two. Happy Anniversary!",
  },
  {
    label: "Corporate Welcome",
    name: "Welcome to the Team",
    quote: "Crafted with pride • Excellence Everyday",
    card: "Thrilled to have you onboard—wishing you great milestones ahead!",
  },
  {
    label: "Festive Blessing",
    name: "Shubh Deepavali",
    quote: "Light, warmth & prosperity to your home",
    card: "Sending warm festive wishes to you and your entire family!",
  },
];

function isDarkColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

function getCategoryDefaults(category: string, name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("kids")) {
    return {
      name: "Little Explorer",
      quote: "Dream Big • Shine Bright",
      card: "Sending big smiles and joyful wishes on your special day!",
    };
  }
  switch (category) {
    case "CORPORATE":
      return {
        name: "Welcome to the Team",
        quote: "Built with pride • Est. 2026",
        card: "Thrilled to have you onboard—wishing you great milestones ahead!",
      };
    case "FESTIVAL":
      return {
        name: "Shubh Deepavali",
        quote: "Light, warmth & prosperity",
        card: "Sending warm festive wishes to you and your entire family!",
      };
    case "COUPLE":
      return {
        name: "Aarav & Diya",
        quote: "Forever Begins Today",
        card: "Wishing you both endless memories and love!",
      };
    default:
      return {
        name: "Happy Birthday!",
        quote: "Handcrafted memories that last forever",
        card: "Wishing you a joyful celebration filled with warmth!",
      };
  }
}

export function GiftCustomizer({ product }: { product: CatalogProduct }) {
  const router = useRouter();
  const { addItem } = useCart();

  const initialVariant = product.variants[0];
  const initialDefaults = getCategoryDefaults(product.category, product.name);
  const isLaser = product.printMethod === "LASER_ENGRAVING";
  const isMug = product.printMethod === "SUBLIMATION";
  const isHoodie = product.name.toLowerCase().includes("hoodie");
  const isInnerColorMug =
    isMug &&
    (product.name.toLowerCase().includes("inner") ||
      product.name.toLowerCase().includes("accent"));

  const [selectedSku, setSelectedSku] = useState(initialVariant?.sku || "");
  const [customName, setCustomName] = useState(initialDefaults.name);
  const [quote, setQuote] = useState(initialDefaults.quote);
  const [fontFamily, setFontFamily] = useState(FONT_OPTIONS[0].value);
  const [textColor, setTextColor] = useState(
    isLaser
      ? "#29180D"
      : !isMug && initialVariant && isDarkColor(initialVariant.colorHex)
        ? "#FFFFFF"
        : "#1C1917"
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoDims, setPhotoDims] = useState({ width: 0, height: 0 });
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoCrop, setPhotoCrop] = useState<"rounded" | "circle" | "square">("rounded");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [giftWrap, setGiftWrap] = useState(true);
  const [greetingCardMessage, setGreetingCardMessage] = useState(initialDefaults.card);
  const [quantity, setQuantity] = useState(1);
  const [savingToCart, setSavingToCart] = useState(false);
  const [addedBanner, setAddedBanner] = useState(false);

  // Quick product-page delivery pincode check
  const [pinInput, setPinInput] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinSummary, setPinSummary] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.sku === selectedSku) || product.variants[0];

  const minRecommendedW = Math.round(product.printWidthPx * 0.45);
  const minRecommendedH = Math.round(product.printHeightPx * 0.45);
  const photoResolutionOk =
    !photoUrl ||
    (photoDims.width >= minRecommendedW && photoDims.height >= minRecommendedH);

  const cropClass =
    photoCrop === "circle"
      ? "rounded-full"
      : photoCrop === "square"
        ? "rounded-none"
        : "rounded-md";

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.replace(/\D/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setPinError("Enter a valid 6-digit pincode.");
      setPinSummary(null);
      return;
    }
    setPinLoading(true);
    setPinError(null);
    try {
      const res = await fetch(`/api/couriers?pincode=${cleaned}&payment_method=prepaid`);
      const data = (await res.json()) as {
        couriers?: Array<{ courier_name: string; price_inr: number; estimated_days: number }>;
        error?: string;
      };
      if (!res.ok || !data.couriers?.length) {
        throw new Error(data.error || "Not serviceable for this pincode.");
      }
      const fastest = [...data.couriers].sort((a, b) => a.estimated_days - b.estimated_days)[0];
      const cheapest = [...data.couriers].sort((a, b) => a.price_inr - b.price_inr)[0];
      setPinSummary(
        `Deliverable to ${cleaned}: Fastest ${fastest.estimated_days}d (${fastest.courier_name} ₹${fastest.price_inr}) • Economy ${cheapest.estimated_days}d (₹${cheapest.price_inr})`
      );
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Could not check pincode");
      setPinSummary(null);
    } finally {
      setPinLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);

    try {
      const objectUrl = URL.createObjectURL(file);
      const dims = await new Promise<{ width: number; height: number }>((resolve) => {
        const img = new Image();
        img.onload = () => {
          resolve({ width: img.naturalWidth, height: img.naturalHeight });
          URL.revokeObjectURL(objectUrl);
        };
        img.onerror = () => {
          resolve({ width: 0, height: 0 });
          URL.revokeObjectURL(objectUrl);
        };
        img.src = objectUrl;
      });
      setPhotoDims(dims);

      const form = new FormData();
      form.append("file", file);
      form.append("purpose", "customizer");

      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Upload failed");
      }
      setPhotoUrl(data.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  const renderCompositeCanvas = async (): Promise<HTMLCanvasElement | null> => {
    const canvas = document.createElement("canvas");
    canvas.width = product.printWidthPx;
    canvas.height = product.printHeightPx;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = isLaser ? "#D7B892" : selectedVariant?.colorHex || "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (photoUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const boxW = Math.round(canvas.width * 0.5);
          const boxH = Math.round(canvas.height * 0.5);
          const x = Math.round((canvas.width - boxW) / 2);
          const y = Math.round(canvas.height * 0.1);

          ctx.save();
          if (photoCrop === "circle") {
            const r = Math.min(boxW, boxH) / 2;
            ctx.beginPath();
            ctx.arc(x + boxW / 2, y + boxH / 2, r, 0, Math.PI * 2);
            ctx.clip();
          } else if (photoCrop === "rounded") {
            ctx.beginPath();
            ctx.roundRect(x, y, boxW, boxH, 28);
            ctx.clip();
          } else {
            ctx.beginPath();
            ctx.rect(x, y, boxW, boxH);
            ctx.clip();
          }

          if (isLaser) {
            ctx.filter = "grayscale(100%) contrast(150%)";
          }
          const drawW = boxW * photoZoom;
          const drawH = boxH * photoZoom;
          const drawX = x - (drawW - boxW) / 2;
          const drawY = y - (drawH - boxH) / 2;
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
          ctx.restore();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = photoUrl;
      });
    }

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    const nameSize = Math.round(canvas.height * 0.085);
    ctx.font = `bold ${nameSize}px ${fontFamily}`;
    ctx.fillText(customName || "Your Name", canvas.width / 2, Math.round(canvas.height * 0.74));

    const quoteSize = Math.round(canvas.height * 0.046);
    ctx.font = `italic ${quoteSize}px ${fontFamily}`;
    ctx.fillText(quote || "", canvas.width / 2, Math.round(canvas.height * 0.84));
    return canvas;
  };

  const handleExport300Dpi = async () => {
    const canvas = await renderCompositeCanvas();
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `${selectedVariant?.sku || product.slug}-300dpi.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleAddToCart = async (goToCart: boolean) => {
    if (!selectedVariant) return;
    setSavingToCart(true);
    let printReadyExportUrl: string | null = null;

    try {
      const canvas = await renderCompositeCanvas();
      if (canvas) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/png")
        );
        if (blob) {
          const form = new FormData();
          form.append("file", blob, `${selectedVariant.sku}-300dpi.png`);
          form.append("purpose", "print");
          const uploadRes = await fetch("/api/uploads", { method: "POST", body: form });
          if (uploadRes.ok) {
            const uploaded = (await uploadRes.json()) as { url?: string };
            printReadyExportUrl = uploaded.url || null;
          }
        }
      }
    } catch {
      // Non-fatal: still allow adding to cart with source customization metadata
    } finally {
      setSavingToCart(false);
    }

    addItem({
      productSlug: product.slug,
      productName: product.name,
      printMethod: product.printMethod,
      supplier: product.supplier || "MERCH_FACTORY",
      sku: selectedVariant.sku,
      variantLabel: selectedVariant.label,
      colorHex: selectedVariant.colorHex,
      unitPriceInr: selectedVariant.priceInr,
      quantity,
      customization: {
        customName,
        quote,
        fontFamily,
        textColor,
        photoUrl,
        photoWidth: photoDims.width,
        photoHeight: photoDims.height,
        photoResolutionOk,
        photoZoom,
        photoCrop,
        giftWrap,
        greetingCardMessage,
        printReadySpec: `${product.printWidthPx}x${product.printHeightPx}@${product.printDpi}dpi`,
        printReadyExportUrl,
      },
    });
    trackEvent("add_to_cart", {
      currency: "INR",
      value: selectedVariant.priceInr * quantity,
      item_id: selectedVariant.sku,
      item_name: product.name,
      quantity,
    });
    if (goToCart) {
      router.push("/cart");
    } else {
      setAddedBanner(true);
      setTimeout(() => setAddedBanner(false), 3000);
    }
  };

  const itemUnitTotal =
    (selectedVariant?.priceInr || product.basePriceInr) +
    (giftWrap ? GIFT_WRAP_PRICE_INR : 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Canvas / SVG Live Mockup Engine */}
        <div className="lg:col-span-6 space-y-4">
          <div className="sticky top-24 rounded-3xl border border-[#E7E0D6] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2ECE3] pb-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C2410C]">
                  Live Canvas / SVG Mockup Engine
                </span>
                <p className="font-mono text-xs text-[#78716C]">
                  Print Area: {product.printWidthPx}×{product.printHeightPx} px ({product.printDpi} DPI)
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport300Dpi}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#C2410C]" />
                Export 300 DPI PNG
              </button>
            </div>

            <motion.div
              layout
              className="my-6 relative flex min-h-[380px] items-center justify-center rounded-2xl bg-[#FAF7F2] border border-[#EFE9DF] p-6 overflow-hidden"
            >
              {isMug ? (
                <div className="relative flex items-center justify-center">
                  <svg viewBox="0 0 340 250" className="w-80 h-60 drop-shadow-md">
                    <path
                      d="M245 70 C295 70, 295 180, 245 180"
                      fill="none"
                      stroke={
                        isInnerColorMug
                          ? selectedVariant?.colorHex || "#B91C1C"
                          : selectedVariant?.colorHex === "#FFFFFF"
                            ? "#E2D8CA"
                            : selectedVariant?.colorHex || "#E2D8CA"
                      }
                      strokeWidth="22"
                      strokeLinecap="round"
                    />
                    <rect
                      x="55"
                      y="38"
                      width="195"
                      height="175"
                      rx="18"
                      fill={isInnerColorMug ? "#FFFFFF" : selectedVariant?.colorHex || "#FFFFFF"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                    />
                    <ellipse
                      cx="152"
                      cy="38"
                      rx="97"
                      ry="14"
                      fill={isInnerColorMug ? selectedVariant?.colorHex || "#B91C1C" : "#F5EFE6"}
                      stroke="#D6CFC4"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center pr-12 pt-3">
                    <div className="w-40 h-32 rounded-lg border border-dashed border-[#C2410C]/60 bg-white/75 backdrop-blur-[1px] p-2.5 flex flex-col items-center justify-center text-center overflow-hidden">
                      {photoUrl && (
                        <div className={`mb-1.5 h-14 w-14 overflow-hidden border border-black/10 ${cropClass}`}>
                          <NextImage
                            src={photoUrl}
                            alt="Custom upload preview"
                            width={56}
                            height={56}
                            unoptimized
                            className="h-full w-full object-cover transition-transform"
                            style={{ transform: `scale(${photoZoom})` }}
                          />
                        </div>
                      )}
                      <p
                        className="text-sm font-bold leading-tight truncate max-w-full"
                        style={{ fontFamily, color: textColor }}
                      >
                        {customName || "Your Name"}
                      </p>
                      <p
                        className="mt-0.5 text-[10px] leading-tight line-clamp-2"
                        style={{ fontFamily, color: textColor }}
                      >
                        {quote}
                      </p>
                    </div>
                  </div>
                </div>
              ) : isLaser ? (
                <div
                  className="relative flex w-80 h-56 flex-col items-center justify-center rounded-2xl border-4 border-[#3E2411] p-6 shadow-inner text-center"
                  style={{
                    backgroundColor: selectedVariant?.colorHex || "#5C3A21",
                    backgroundImage:
                      "repeating-linear-gradient(12deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 10px)",
                  }}
                >
                  <div className="w-full h-full rounded-xl border border-dashed border-amber-200/40 p-4 flex flex-col items-center justify-center">
                    {photoUrl && (
                      <div className={`mb-2 h-16 w-16 overflow-hidden border border-amber-900/40 ${cropClass}`}>
                        <NextImage
                          src={photoUrl}
                          alt="Engraved upload preview"
                          width={64}
                          height={64}
                          unoptimized
                          className="h-full w-full object-cover grayscale contrast-150 opacity-85 mix-blend-multiply transition-transform"
                          style={{ transform: `scale(${photoZoom})` }}
                        />
                      </div>
                    )}
                    <p
                      className="text-xl font-bold tracking-wide drop-shadow-[0_1px_0_rgba(255,255,255,0.2)]"
                      style={{ fontFamily, color: "#EBD5B3" }}
                    >
                      {customName || "Your Name"}
                    </p>
                    <p
                      className="mt-1 text-xs italic opacity-90"
                      style={{ fontFamily, color: "#EBD5B3" }}
                    >
                      {quote}
                    </p>
                    <span className="mt-2 font-mono text-[10px] uppercase tracking-widest text-amber-200/70">
                      Monochrome Laser Simulation
                    </span>
                  </div>
                </div>
              ) : isHoodie ? (
                <div className="relative flex items-center justify-center">
                  <svg viewBox="0 0 320 310" className="w-76 h-76 drop-shadow-md">
                    {/* Hood */}
                    <path
                      d="M112 42 Q160 8 208 42 L195 62 Q160 44 125 62 Z"
                      fill={selectedVariant?.colorHex || "#1E293B"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                    />
                    {/* Hoodie Body + Long Sleeves */}
                    <path
                      d="M95 54 L125 46 Q160 66 195 46 L225 54 L292 175 L258 192 L225 112 L225 276 L95 276 L95 112 L62 192 L28 175 Z"
                      fill={selectedVariant?.colorHex || "#1E293B"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Kangaroo Pocket */}
                    <path
                      d="M116 218 L204 218 L214 260 L106 260 Z"
                      fill="none"
                      stroke="#D6CFC4"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center pb-8">
                    <div className="w-32 h-36 rounded-lg border border-dashed border-[#C2410C]/80 bg-white/10 backdrop-blur-[1px] p-2 flex flex-col items-center justify-center text-center overflow-hidden">
                      {photoUrl && (
                        <div className={`mb-1.5 h-16 w-16 overflow-hidden border border-white/25 ${cropClass}`}>
                          <NextImage
                            src={photoUrl}
                            alt="Hoodie print preview"
                            width={64}
                            height={64}
                            unoptimized
                            className="h-full w-full object-cover transition-transform"
                            style={{ transform: `scale(${photoZoom})` }}
                          />
                        </div>
                      )}
                      <p
                        className="text-xs font-bold leading-tight truncate max-w-full"
                        style={{ fontFamily, color: textColor }}
                      >
                        {customName || "Your Name"}
                      </p>
                      <p
                        className="mt-0.5 text-[10px] leading-tight line-clamp-2"
                        style={{ fontFamily, color: textColor }}
                      >
                        {quote}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative flex items-center justify-center">
                  <svg viewBox="0 0 320 290" className="w-76 h-72 drop-shadow-md">
                    <path
                      d="M95 36 L130 22 Q160 40 190 22 L225 36 L282 78 L255 120 L225 100 L225 262 L95 262 L95 100 L65 120 L38 78 Z"
                      fill={selectedVariant?.colorHex || "#111827"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center pt-4">
                    <div className="w-32 h-36 rounded-lg border border-dashed border-[#C2410C]/80 bg-white/10 backdrop-blur-[1px] p-2 flex flex-col items-center justify-center text-center overflow-hidden">
                      {photoUrl && (
                        <div className={`mb-1.5 h-16 w-16 overflow-hidden border border-white/25 ${cropClass}`}>
                          <NextImage
                            src={photoUrl}
                            alt="Apparel print preview"
                            width={64}
                            height={64}
                            unoptimized
                            className="h-full w-full object-cover transition-transform"
                            style={{ transform: `scale(${photoZoom})` }}
                          />
                        </div>
                      )}
                      <p
                        className="text-xs font-bold leading-tight truncate max-w-full"
                        style={{ fontFamily, color: textColor }}
                      >
                        {customName || "Your Name"}
                      </p>
                      <p
                        className="mt-0.5 text-[10px] leading-tight line-clamp-2"
                        style={{ fontFamily, color: textColor }}
                      >
                        {quote}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Production & Packaging Specs */}
            <div className="rounded-2xl bg-[#FAF7F2] p-4 text-xs text-[#57534E] space-y-1.5 border border-[#EFE9DF]">
              <p className="font-semibold text-[#1C1917] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#C2410C]" />
                {product.materialSpec}
              </p>
              <p className="flex items-center gap-1.5">
                <Gift className="h-3.5 w-3.5 text-[#C2410C]" />
                {product.packagingSpec}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Configuration & Customizer Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <span className="rounded-full bg-[#F5EFE6] px-3 py-1 text-xs font-semibold text-[#9A3412]">
              {product.category}
            </span>
            <h1 className="mt-3 font-serif text-3xl font-bold text-[#1C1917]">{product.name}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{product.description}</p>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-serif text-3xl font-bold text-[#1C1917]">
                ₹{selectedVariant?.priceInr || product.basePriceInr}
              </span>
              {selectedVariant && (
                <span className="font-mono text-xs text-[#78716C] bg-[#F3EDE3] px-2.5 py-1 rounded-md">
                  SKU: {selectedVariant.sku}
                </span>
              )}
            </div>
          </div>

          {/* Quick Pincode Delivery Estimator */}
          <form
            onSubmit={handleCheckPincode}
            className="rounded-2xl border border-[#E7E0D6] bg-white p-4 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-[#C2410C]" />
                Check Delivery Speed to Your Pincode
              </span>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 400001"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                    className="w-32 rounded-full border border-[#D6CFC4] py-1.5 pl-7 pr-3 font-mono text-xs focus:border-[#C2410C] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={pinLoading}
                  className="rounded-full bg-[#1C1917] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                >
                  {pinLoading ? "..." : "Check"}
                </button>
              </div>
            </div>
            {pinSummary && <p className="text-xs font-medium text-[#047857]">{pinSummary}</p>}
            {pinError && <p className="text-xs font-medium text-red-600">{pinError}</p>}
          </form>

          {/* Variant Selector */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
              1. Select Size & Finish
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((variant) => {
                const active = variant.sku === selectedVariant?.sku;
                return (
                  <button
                    key={variant.sku}
                    type="button"
                    disabled={!variant.inStock}
                    onClick={() => {
                      setSelectedSku(variant.sku);
                      if (!isMug && !isLaser && (textColor === "#1C1917" || textColor === "#FFFFFF")) {
                        setTextColor(isDarkColor(variant.colorHex) ? "#FFFFFF" : "#1C1917");
                      }
                    }}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${
                      active
                        ? "border-[#C2410C] bg-[#FFF7ED] ring-1 ring-[#C2410C]"
                        : "border-[#E7E0D6] bg-white hover:border-[#C2410C]/60"
                    } ${!variant.inStock ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="h-5 w-5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                      <span className="font-semibold text-[#1C1917]">
                        {variant.label} {!variant.inStock ? "(Out of Stock)" : ""}
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-[#44403C]">
                      ₹{variant.priceInr}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Text, Occasion Presets, Font & Color Controls */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#44403C]">
              <Type className="h-4 w-4 text-[#C2410C]" />
              2. Personalize Name, Quote & Typography
            </div>

            <div>
              <span className="block text-[11px] font-medium text-[#78716C] mb-1.5">
                1-Click Occasion Templates:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OCCASION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCustomName(preset.name);
                      setQuote(preset.quote);
                      setGreetingCardMessage(preset.card);
                    }}
                    className="rounded-full border border-[#DFCBB2] bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold text-[#9A3412] hover:bg-[#EFE2D0] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Custom Name / Title
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Enter name or monogram"
                  className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Font Selector
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC4] bg-white px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">
                Custom Quote or Date
              </label>
              <input
                type="text"
                maxLength={100}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Add a heartfelt quote or milestone date"
                className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
              />
            </div>

            {!isLaser && (
              <div>
                <span className="block text-xs font-medium text-[#57534E] mb-2">
                  Ink / Text Color
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setTextColor(c.hex)}
                      title={c.name}
                      className={`h-8 w-8 rounded-full border-2 transition-transform cursor-pointer ${
                        textColor === c.hex
                          ? "border-[#C2410C] scale-110"
                          : "border-[#D6CFC4]"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Photo Upload + Zoom/Crop + 300 DPI Validator */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                <ImagePlus className="h-4 w-4 text-[#C2410C]" />
                3. Upload Custom Photo (Optional)
              </span>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoUrl(null);
                    setPhotoDims({ width: 0, height: 0 });
                    setPhotoZoom(1);
                  }}
                  className="text-xs font-medium text-[#C2410C] hover:underline cursor-pointer"
                >
                  Remove photo
                </button>
              )}
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#CBBFA8] bg-[#FAF7F2] px-4 py-5 text-center hover:border-[#C2410C] transition-colors">
              <Wand2 className="h-5 w-5 text-[#C2410C]" />
              <span className="mt-1.5 text-xs font-semibold text-[#1C1917]">
                {uploading ? "Uploading & verifying resolution..." : "Click to upload PNG, JPG, WEBP, or SVG"}
              </span>
              <span className="mt-0.5 text-[11px] text-[#78716C]">
                Recommended ≥ {minRecommendedW}×{minRecommendedH} px for crisp {product.printDpi} DPI print
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {uploadError && (
              <p className="text-xs font-medium text-red-600">{uploadError}</p>
            )}

            {photoUrl && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3 text-xs">
                  <div>
                    <span className="block font-medium text-[#44403C] mb-1">
                      Zoom ({photoZoom.toFixed(1)}×)
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.1}
                      value={photoZoom}
                      onChange={(e) => setPhotoZoom(Number(e.target.value))}
                      className="w-full accent-[#C2410C]"
                    />
                  </div>
                  <div>
                    <span className="block font-medium text-[#44403C] mb-1">Frame Shape</span>
                    <div className="flex gap-1.5">
                      {(["rounded", "circle", "square"] as const).map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => setPhotoCrop(shape)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                            photoCrop === shape
                              ? "bg-[#1C1917] text-white"
                              : "border border-[#D6CFC4] bg-white text-[#44403C]"
                          }`}
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className={`flex items-start gap-2 rounded-xl p-3 text-xs ${
                    photoResolutionOk
                      ? "bg-[#ECFDF5] text-[#065F46]"
                      : "bg-[#FFFBEB] text-[#92400E]"
                  }`}
                >
                  {photoResolutionOk ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : isHoodie ? (
                <div className="relative flex items-center justify-center">
                  <svg viewBox="0 0 320 310" className="w-76 h-76 drop-shadow-md">
                    {/* Hood */}
                    <path
                      d="M112 42 Q160 8 208 42 L195 62 Q160 44 125 62 Z"
                      fill={selectedVariant?.colorHex || "#1E293B"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                    />
                    {/* Hoodie Body + Long Sleeves */}
                    <path
                      d="M95 54 L125 46 Q160 66 195 46 L225 54 L292 175 L258 192 L225 112 L225 276 L95 276 L95 112 L62 192 L28 175 Z"
                      fill={selectedVariant?.colorHex || "#1E293B"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Kangaroo Pocket */}
                    <path
                      d="M116 218 L204 218 L214 260 L106 260 Z"
                      fill="none"
                      stroke="#D6CFC4"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center pb-8">
                    <div className="w-32 h-36 rounded-lg border border-dashed border-[#C2410C]/80 bg-white/10 backdrop-blur-[1px] p-2 flex flex-col items-center justify-center text-center overflow-hidden">
                      {photoUrl && (
                        <div className={`mb-1.5 h-16 w-16 overflow-hidden border border-white/25 ${cropClass}`}>
                          <NextImage
                            src={photoUrl}
                            alt="Hoodie print preview"
                            width={64}
                            height={64}
                            unoptimized
                            className="h-full w-full object-cover transition-transform"
                            style={{ transform: `scale(${photoZoom})` }}
                          />
                        </div>
                      )}
                      <p
                        className="text-xs font-bold leading-tight truncate max-w-full"
                        style={{ fontFamily, color: textColor }}
                      >
                        {customName || "Your Name"}
                      </p>
                      <p
                        className="mt-0.5 text-[10px] leading-tight line-clamp-2"
                        style={{ fontFamily, color: textColor }}
                      >
                        {quote}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {photoResolutionOk
                        ? `Print-Ready Resolution (${photoDims.width}×${photoDims.height} px)`
                        : `Low-Resolution Photo (${photoDims.width}×${photoDims.height} px)`}
                    </p>
                    {!photoResolutionOk && (
                      <p className="mt-0.5">
                        For 300 DPI Design Verification, upload an image at least {minRecommendedW}×
                        {minRecommendedH} px to avoid print softness.
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Gift Wrapping & Greeting Card */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="h-4 w-4 accent-[#C2410C]"
                />
                <span className="text-sm font-semibold text-[#1C1917]">
                  Add Premium Gift Wrapping (+₹{GIFT_WRAP_PRICE_INR}/item)
                </span>
              </label>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">
                Custom Greeting-Card Message Box
              </label>
              <textarea
                rows={2}
                maxLength={220}
                value={greetingCardMessage}
                onChange={(e) => setGreetingCardMessage(e.target.value)}
                placeholder="Write a personal note printed inside the greeting card..."
                className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm focus:border-[#C2410C] focus:outline-none"
              />
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-full border border-[#D6CFC4]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-sm font-bold hover:text-[#C2410C] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-12 text-center text-sm font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(500, q + 1))}
                    className="px-3 py-1.5 text-sm font-bold hover:text-[#C2410C] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-[11px] text-[#78716C]">Line Total</span>
                <span className="font-serif text-2xl font-bold text-[#1C1917]">
                  ₹{itemUnitTotal * quantity}
                </span>
              </div>
            </div>

            {quantity > 25 && (
              <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3 text-xs text-[#92400E]">
                Orders over 25 pieces trigger corporate bulk review (Merch Factory `422
                BULK_ORDER_NEEDS_REVIEW` protection) and will be queued without charging upfront.
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={savingToCart}
                onClick={() => void handleAddToCart(false)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#1C1917] bg-white px-5 py-3 text-sm font-semibold text-[#1C1917] hover:bg-[#FAF7F2] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {savingToCart ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isHoodie ? (
                <div className="relative flex items-center justify-center">
                  <svg viewBox="0 0 320 310" className="w-76 h-76 drop-shadow-md">
                    {/* Hood */}
                    <path
                      d="M112 42 Q160 8 208 42 L195 62 Q160 44 125 62 Z"
                      fill={selectedVariant?.colorHex || "#1E293B"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                    />
                    {/* Hoodie Body + Long Sleeves */}
                    <path
                      d="M95 54 L125 46 Q160 66 195 46 L225 54 L292 175 L258 192 L225 112 L225 276 L95 276 L95 112 L62 192 L28 175 Z"
                      fill={selectedVariant?.colorHex || "#1E293B"}
                      stroke="#D6CFC4"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Kangaroo Pocket */}
                    <path
                      d="M116 218 L204 218 L214 260 L106 260 Z"
                      fill="none"
                      stroke="#D6CFC4"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center pb-8">
                    <div className="w-32 h-36 rounded-lg border border-dashed border-[#C2410C]/80 bg-white/10 backdrop-blur-[1px] p-2 flex flex-col items-center justify-center text-center overflow-hidden">
                      {photoUrl && (
                        <div className={`mb-1.5 h-16 w-16 overflow-hidden border border-white/25 ${cropClass}`}>
                          <NextImage
                            src={photoUrl}
                            alt="Hoodie print preview"
                            width={64}
                            height={64}
                            unoptimized
                            className="h-full w-full object-cover transition-transform"
                            style={{ transform: `scale(${photoZoom})` }}
                          />
                        </div>
                      )}
                      <p
                        className="text-xs font-bold leading-tight truncate max-w-full"
                        style={{ fontFamily, color: textColor }}
                      >
                        {customName || "Your Name"}
                      </p>
                      <p
                        className="mt-0.5 text-[10px] leading-tight line-clamp-2"
                        style={{ fontFamily, color: textColor }}
                      >
                        {quote}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                  <ShoppingBag className="h-4 w-4" />
                )}
                Add to Cart
              </button>
              <button
                type="button"
                disabled={savingToCart}
                onClick={() => void handleAddToCart(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C2410C] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#9A3412] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {savingToCart ? "Saving 300 DPI File..." : "Proceed to Checkout →"}
              </button>
            </div>

            {addedBanner && (
              <p className="text-center text-xs font-semibold text-[#047857]">
                Added to cart with 300 DPI print file! Continue customizing or proceed to Cart.
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                const origin =
                  typeof window !== "undefined" ? window.location.origin : "https://gifts.vibears.in";
                const text = `✨ Look at this custom ${product.name} I'm designing on Vibears Gifts ("${customName || "Personalized"}") — Rs.${selectedVariant?.priceInr || product.basePriceInr}!\n👉 Customize yours here: ${origin}/gifts/${product.slug}`;
                trackEvent("share_gift", { slug: product.slug, channel: "whatsapp" });
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(text)}`,
                  "_blank",
                  "noopener,noreferrer"
                );
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-5 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              Ask a Friend / Share Design Preview on WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
