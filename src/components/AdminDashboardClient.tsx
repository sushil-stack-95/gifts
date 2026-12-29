"use client";

import React, { useCallback, useEffect, useState } from "react";
import NextImage from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  MousePointerClick,
  Package,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Upload,
  Users,
  Wallet,
  Webhook,
} from "lucide-react";
import { DEAL_CATEGORIES, DEAL_MERCHANTS } from "@/lib/partner-deals";

interface AdminVariant {
  id: string;
  sku: string;
  label: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceInr: number;
  costPriceInr: number;
  inStock: boolean;
}

interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  printMethod: string;
  basePriceInr: number;
  printWidthPx: number;
  printHeightPx: number;
  printDpi: number;
  featured: boolean;
  active: boolean;
  supplier: string;
  mfProductId: string | null;
  variants: AdminVariant[];
}

interface AdminOrder {
  id: string;
  orderRef: string;
  supplier: string;
  mfOrderId: string | null;
  qikinkOrderId: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  orderValueInr: number;
  estimatedCostInr: number;
  netMarginInr: number;
  courierName: string | null;
  courierRule: string;
  awbNumber: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddressJson: string;
  isBulkReview: boolean;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  retryCount: number;
  createdAt: string;
  items: Array<{
    id: string;
    sku: string;
    productName: string;
    variantLabel: string;
    quantity: number;
    unitPriceInr: number;
    customizationJson: string;
  }>;
}

interface AdminReturn {
  id: string;
  orderId: string;
  reason: string;
  notes: string;
  damagePhotoUrlsJson: string;
  status: string;
  createdAt: string;
  order: {
    orderRef: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    status: string;
  };
}

interface AdminWebhook {
  id: string;
  eventKey: string;
  eventType: string;
  payloadJson: string;
  signatureValid: boolean;
  processedAt: string;
}

interface AdminAlertItem {
  id: string;
  severity: string;
  code: string;
  title: string;
  message: string;
  orderRef: string | null;
  createdAt: string;
}

interface ImportCandidate {
  id: string;
  name?: string;
  title?: string;
  color?: string;
  status?: string;
  description?: string;
  alreadyMapped: boolean;
  variants: Array<{
    sku: string;
    title?: string;
    size?: string;
    color?: string;
    price_inr?: number;
    in_stock?: boolean;
  }>;
}

interface AdminAffiliatePayout {
  id: string;
  amountInr: number;
  referenceNote: string;
  createdAt: string;
}

interface AdminAffiliate {
  id: string;
  name: string;
  email: string;
  phone: string;
  code: string;
  upiId: string | null;
  commissionPercent: number;
  discountPercent: number;
  active: boolean;
  totalClicks: number;
  totalOrders: number;
  pendingInr: number;
  approvedInr: number;
  totalEarnedInr: number;
  totalPaidInr: number;
  balanceDueInr: number;
  payouts: AdminAffiliatePayout[];
}

interface AdminPartnerDeal {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  merchant: string;
  category: string;
  affiliateUrl: string;
  imageUrl: string | null;
  offerPriceInr: number;
  mrpInr: number | null;
  badgeText: string | null;
  clicks: number;
  reportedProfitInr: number;
  featured: boolean;
  active: boolean;
  createdAt: string;
}

interface AdminSubscriberLead {
  id: string;
  contact: string;
  channel: string;
  interest: string;
  sourcePage: string | null;
  createdAt: string;
}

interface OverviewResponse {
  summary: {
    totalRevenueInr: number;
    totalMarginInr: number;
    totalOrders: number;
    attentionOrdersCount: number;
    openReturnsCount: number;
    activeProductsCount: number;
    totalSkusCount: number;
  };
  configStatus: {
    dryRun: boolean;
    mfApiKeySet: boolean;
    webhookSecretSet: boolean;
    razorpaySet: boolean;
    qikinkSet: boolean;
    qikinkDryRun: boolean;
    qikinkEnv: string;
    siteUrl: string;
  };
  alerts: AdminAlertItem[];
  products: AdminProduct[];
  orders: AdminOrder[];
  returns: AdminReturn[];
  webhooks: AdminWebhook[];
  affiliates?: AdminAffiliate[];
  partnerDeals?: AdminPartnerDeal[];
  leads?: AdminSubscriberLead[];
}

const PRINT_PRESETS: Record<string, { width: number; height: number; dpi: number }> = {
  SUBLIMATION: { width: 2400, height: 1050, dpi: 300 },
  DTG_EMBROIDERY: { width: 3000, height: 3600, dpi: 300 },
  LASER_ENGRAVING: { width: 1800, height: 1200, dpi: 300 },
};

export function AdminDashboardClient({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "products" | "orders" | "returns" | "deals" | "affiliates" | "leads" | "webhooks"
  >("products");

  const [orderFilter, setOrderFilter] = useState<string>("ALL");
  const [orderSearch, setOrderSearch] = useState("");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // New Product form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdTagline, setNewProdTagline] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("BIRTHDAY");
  const [newProdMethod, setNewProdMethod] = useState("SUBLIMATION");
  const [newProdSupplier, setNewProdSupplier] = useState("MERCH_FACTORY");
  const [newProdPrice, setNewProdPrice] = useState("499");
  const [newProdCost, setNewProdCost] = useState("220");
  const [newProdSku, setNewProdSku] = useState("");
  const [newProdColorName, setNewProdColorName] = useState("Snow White");
  const [newProdColorHex, setNewProdColorHex] = useState("#FFFFFF");
  const [newProdSize, setNewProdSize] = useState("Standard");

  // Qikink Starter Catalog
  const [showQikinkStarter, setShowQikinkStarter] = useState(false);
  const [qikinkTemplates, setQikinkTemplates] = useState<
    Array<{
      id: string;
      name: string;
      category: string;
      printMethod: string;
      description: string;
      costPriceInr: number;
      defaultSku: string;
      alreadyMapped: boolean;
    }>
  >([]);
  const [qikinkMarkup, setQikinkMarkup] = useState("120");
  const [loadingQikink, setLoadingQikink] = useState(false);

  // 1-Click Merch Factory Importer
  const [showImporter, setShowImporter] = useState(false);
  const [importCandidates, setImportCandidates] = useState<ImportCandidate[]>([]);
  const [importCategory, setImportCategory] = useState("BIRTHDAY");
  const [importMethod, setImportMethod] = useState("DTG_EMBROIDERY");
  const [importBaseCost, setImportBaseCost] = useState("380");
  const [importMarkup, setImportMarkup] = useState("85");
  const [loadingImporter, setLoadingImporter] = useState(false);

  // Add Variant per product
  const [variantDraftFor, setVariantDraftFor] = useState<string | null>(null);
  const [draftSku, setDraftSku] = useState("");
  const [draftSize, setDraftSize] = useState("L");
  const [draftColorName, setDraftColorName] = useState("Classic Black");
  const [draftColorHex, setDraftColorHex] = useState("#111827");
  const [draftPrice, setDraftPrice] = useState("799");
  const [draftCost, setDraftCost] = useState("390");

  // Edit Product & Variant SKU
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("BIRTHDAY");
  const [editBasePrice, setEditBasePrice] = useState("299");
  const [editSupplier, setEditSupplier] = useState("QIKINK");

  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [editVarSku, setEditVarSku] = useState("");
  const [editVarLabel, setEditVarLabel] = useState("");
  const [editVarPrice, setEditVarPrice] = useState("299");
  const [editVarCost, setEditVarCost] = useState("121");

  // Affiliate management state
  const [affName, setAffName] = useState("");
  const [affEmail, setAffEmail] = useState("");
  const [affPhone, setAffPhone] = useState("");
  const [affCode, setAffCode] = useState("");
  const [affUpi, setAffUpi] = useState("");
  const [affCommission, setAffCommission] = useState("10");
  const [affDiscount, setAffDiscount] = useState("5");
  const [creatingAff, setCreatingAff] = useState(false);
  const [payoutForId, setPayoutForId] = useState<string | null>(null);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutNote, setPayoutNote] = useState("");

  // EarnKaro / External Partner Deals state
  const [dealTitle, setDealTitle] = useState("");
  const [dealSubtitle, setDealSubtitle] = useState("");
  const [dealMerchant, setDealMerchant] = useState<string>("Flipkart");
  const [dealCategory, setDealCategory] = useState<string>("BIRTHDAY");
  const [dealAffiliateUrl, setDealAffiliateUrl] = useState("");
  const [dealImageUrl, setDealImageUrl] = useState("");
  const [dealOfferPrice, setDealOfferPrice] = useState("");
  const [dealMrp, setDealMrp] = useState("");
  const [dealBadgeText, setDealBadgeText] = useState("");
  const [creatingDeal, setCreatingDeal] = useState(false);
  const [uploadingDealImg, setUploadingDealImg] = useState(false);
  const [editingDealId, setEditingDealId] = useState<string | null>(null);
  const [editDealTitle, setEditDealTitle] = useState("");
  const [editDealUrl, setEditDealUrl] = useState("");
  const [editDealPrice, setEditDealPrice] = useState("");
  const [editDealMrp, setEditDealMrp] = useState("");
  const [editDealImageUrl, setEditDealImageUrl] = useState("");
  const [profitDealId, setProfitDealId] = useState<string | null>(null);
  const [profitAddAmount, setProfitAddAmount] = useState("");
  const [bulkUrlsText, setBulkUrlsText] = useState("");
  const [importingDeals, setImportingDeals] = useState(false);

  const showBanner = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) throw new Error("Failed to load admin overview");
      const json = (await res.json()) as OverviewResponse;
      setData(json);
    } catch (err) {
      showBanner(err instanceof Error ? err.message : "Unable to load admin data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    const init = async () => {
      try {
        const res = await fetch("/api/admin/overview", { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        if (res.ok) {
          const json = (await res.json()) as OverviewResponse;
          if (!cancelled) setData(json);
        }
      } catch {
        // handled via manual refresh
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [authenticated]);

  const handleCreateAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAff(true);
    try {
      const res = await fetch("/api/admin/affiliates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: affName,
          email: affEmail,
          phone: affPhone,
          code: affCode,
          upiId: affUpi,
          commissionPercent: Number(affCommission) || 10,
          discountPercent: Number(affDiscount) || 5,
        }),
      });
      const json = (await res.json()) as { error?: string; affiliate?: { code: string } };
      if (!res.ok) {
        showBanner(json.error || "Could not create affiliate partner");
        return;
      }
      setAffName("");
      setAffEmail("");
      setAffPhone("");
      setAffCode("");
      setAffUpi("");
      showBanner(`Affiliate ${json.affiliate?.code || ""} created!`);
      await loadOverview();
    } finally {
      setCreatingAff(false);
    }
  };

  const handleToggleAffiliate = async (aff: AdminAffiliate) => {
    const res = await fetch(`/api/admin/affiliates/${aff.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !aff.active }),
    });
    if (!res.ok) {
      showBanner("Failed to update affiliate status");
      return;
    }
    showBanner(`${aff.code} is now ${!aff.active ? "Active" : "Paused"}.`);
    await loadOverview();
  };

  const handleRecordPayout = async (e: React.FormEvent, affiliateId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/affiliates/${affiliateId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        payoutAmountInr: Number(payoutAmount),
        referenceNote: payoutNote,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Failed to record payout");
      return;
    }
    setPayoutForId(null);
    setPayoutAmount("");
    setPayoutNote("");
    showBanner("Affiliate payout recorded.");
    await loadOverview();
  };

  const handleCopyAffiliateLink = async (code: string) => {
    const siteUrl = data?.configStatus.siteUrl || "https://gifts.vibears.in";
    const url = `${siteUrl}/?ref=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      showBanner(`Copied referral link: ${url}`);
    } catch {
      showBanner(url);
    }
  };

  const handleDealImageUpload = async (file: File) => {
    setUploadingDealImg(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        showBanner(json.error || "Image upload failed");
        return;
      }
      setDealImageUrl(json.url);
      showBanner("Product image uploaded.");
    } finally {
      setUploadingDealImg(false);
    }
  };

  const handleCreatePartnerDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingDeal(true);
    try {
      const res = await fetch("/api/admin/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: dealTitle,
          subtitle: dealSubtitle,
          merchant: dealMerchant,
          category: dealCategory,
          affiliateUrl: dealAffiliateUrl,
          imageUrl: dealImageUrl,
          offerPriceInr: Number(dealOfferPrice),
          mrpInr: dealMrp ? Number(dealMrp) : null,
          badgeText: dealBadgeText,
          featured: true,
        }),
      });
      const json = (await res.json()) as { error?: string; deal?: { slug: string } };
      if (!res.ok) {
        showBanner(json.error || "Could not save partner deal");
        return;
      }
      setDealTitle("");
      setDealSubtitle("");
      setDealAffiliateUrl("");
      setDealImageUrl("");
      setDealOfferPrice("");
      setDealMrp("");
      setDealBadgeText("");
      showBanner(`Deal live at /deals and /go/${json.deal?.slug || ""}!`);
      await loadOverview();
    } finally {
      setCreatingDeal(false);
    }
  };

  const handleTogglePartnerDeal = async (deal: AdminPartnerDeal) => {
    const res = await fetch(`/api/admin/deals/${deal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !deal.active }),
    });
    if (!res.ok) {
      showBanner("Failed to toggle deal status");
      return;
    }
    showBanner(`${deal.title} is now ${!deal.active ? "Active" : "Paused"}.`);
    await loadOverview();
  };

  const handleSaveEditDeal = async (e: React.FormEvent, dealId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editDealTitle,
        affiliateUrl: editDealUrl,
        offerPriceInr: Number(editDealPrice) || 1,
        mrpInr: editDealMrp ? Number(editDealMrp) : null,
        imageUrl: editDealImageUrl || null,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Failed to update deal");
      return;
    }
    setEditingDealId(null);
    showBanner("Partner deal updated.");
    await loadOverview();
  };

  const handleLogDealProfit = async (e: React.FormEvent, dealId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addProfitInr: Number(profitAddAmount) }),
    });
    if (!res.ok) {
      showBanner("Could not log EarnKaro profit");
      return;
    }
    setProfitDealId(null);
    setProfitAddAmount("");
    showBanner("Logged EarnKaro profit.");
    await loadOverview();
  };

  const handleDeletePartnerDeal = async (dealId: string) => {
    const res = await fetch(`/api/admin/deals/${dealId}`, { method: "DELETE" });
    if (!res.ok) {
      showBanner("Could not delete deal");
      return;
    }
    showBanner("Partner deal deleted.");
    await loadOverview();
  };

  const handleCopyDealLink = async (slug: string) => {
    const siteUrl = data?.configStatus.siteUrl || "https://gifts.vibears.in";
    const url = `${siteUrl}/go/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showBanner(`Copied tracked link: ${url}`);
    } catch {
      showBanner(url);
    }
  };

  const handleBulkImportDeals = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportingDeals(true);
    try {
      const res = await fetch("/api/admin/deals/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urlsText: bulkUrlsText }),
      });
      const json = (await res.json()) as {
        addedCount?: number;
        skippedDuplicatesCount?: number;
        failed?: Array<{ url: string; reason: string }>;
        error?: string;
      };
      if (!res.ok) {
        showBanner(json.error || "Bulk import failed");
        return;
      }
      setBulkUrlsText("");
      showBanner(
        `Imported ${json.addedCount || 0} deals (skipped ${json.skippedDuplicatesCount || 0} duplicates${
          json.failed && json.failed.length > 0 ? `, ${json.failed.length} failed` : ""
        }).`
      );
      await loadOverview();
    } finally {
      setImportingDeals(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || !json.authenticated) {
        throw new Error(json.error || "Login failed");
      }
      setPassword("");
      setAuthenticated(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setData(null);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const preset = PRINT_PRESETS[newProdMethod] || PRINT_PRESETS.SUBLIMATION;
    const priceNum = Number(newProdPrice) || 499;
    const costNum = Number(newProdCost) || Math.round(priceNum * 0.5);

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProdName,
        tagline: newProdTagline,
        category: newProdCategory,
        printMethod: newProdMethod,
        supplier: newProdSupplier,
        basePriceInr: priceNum,
        printWidthPx: preset.width,
        printHeightPx: preset.height,
        printDpi: preset.dpi,
        featured: true,
        variants: [
          {
            sku: newProdSku,
            label: `${newProdColorName} (${newProdSize})`,
            size: newProdSize,
            colorName: newProdColorName,
            colorHex: newProdColorHex,
            priceInr: priceNum,
            costPriceInr: costNum,
          },
        ],
      }),
    });

    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Could not create product");
      return;
    }

    setNewProdName("");
    setNewProdTagline("");
    setNewProdSku("");
    setShowNewProduct(false);
    showBanner("New product & SKU added to live catalog.");
    await loadOverview();
  };

  const handleOpenQikinkStarter = async () => {
    if (showQikinkStarter) {
      setShowQikinkStarter(false);
      return;
    }
    setShowQikinkStarter(true);
    setLoadingQikink(true);
    try {
      const res = await fetch("/api/admin/products/qikink-templates");
      const json = (await res.json()) as { templates?: typeof qikinkTemplates };
      setQikinkTemplates(json.templates || []);
    } finally {
      setLoadingQikink(false);
    }
  };

  const handleImportQikinkTemplate = async (templateId: string, name: string) => {
    const res = await fetch("/api/admin/products/qikink-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId,
        markupPercent: Number(qikinkMarkup) || 120,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Could not add Qikink product");
      return;
    }
    showBanner(`Added Qikink product "${name}" with ${qikinkMarkup}% markup.`);
    await handleOpenQikinkStarter();
    setShowQikinkStarter(true);
    await loadOverview();
  };

  const handleOpenImporter = async () => {
    if (showImporter) {
      setShowImporter(false);
      return;
    }
    setShowImporter(true);
    setLoadingImporter(true);
    try {
      const res = await fetch("/api/admin/products/import");
      const json = (await res.json()) as { candidates?: ImportCandidate[] };
      setImportCandidates(json.candidates || []);
    } finally {
      setLoadingImporter(false);
    }
  };

  const handleImportCandidate = async (candidate: ImportCandidate) => {
    const resolvedTitle = candidate.name || candidate.title || "Custom Product";
    const res = await fetch("/api/admin/products/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mfProductId: candidate.id,
        name: resolvedTitle,
        title: resolvedTitle,
        color: candidate.color,
        description: candidate.description,
        category: importCategory,
        printMethod: importMethod,
        baseCostInr: Number(importBaseCost) || 380,
        markupPercent: Number(importMarkup) || 85,
        variants: candidate.variants,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Import failed");
      return;
    }
    showBanner(`Imported "${resolvedTitle}" with ${importMarkup}% markup.`);
    await handleOpenImporter();
    setShowImporter(true);
    await loadOverview();
  };

  const handleToggleProductField = async (
    productId: string,
    patch: { active?: boolean; featured?: boolean }
  ) => {
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) await loadOverview();
  };

  const handleStartEditProduct = (product: AdminProduct) => {
    if (editingProductId === product.id) {
      setEditingProductId(null);
      return;
    }
    setEditingProductId(product.id);
    setEditName(product.name);
    setEditTagline(product.tagline);
    setEditDescription(product.description);
    setEditCategory(product.category);
    setEditBasePrice(String(product.basePriceInr));
    setEditSupplier(product.supplier || "MERCH_FACTORY");
  };

  const handleSaveEditProduct = async (e: React.FormEvent, productId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        tagline: editTagline,
        description: editDescription,
        category: editCategory,
        basePriceInr: Number(editBasePrice) || 299,
        supplier: editSupplier,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Could not update product");
      return;
    }
    setEditingProductId(null);
    showBanner("Product details updated.");
    await loadOverview();
  };

  const handleStartEditVariant = (v: AdminVariant) => {
    if (editingVariantId === v.id) {
      setEditingVariantId(null);
      return;
    }
    setEditingVariantId(v.id);
    setEditVarSku(v.sku);
    setEditVarLabel(v.label);
    setEditVarPrice(String(v.priceInr));
    setEditVarCost(String(v.costPriceInr));
  };

  const handleSaveEditVariant = async (e: React.FormEvent, productId: string, variantId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantUpdate: {
          id: variantId,
          sku: editVarSku,
          label: editVarLabel,
          priceInr: Number(editVarPrice) || 299,
          costPriceInr: Number(editVarCost) || 121,
        },
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Could not update SKU");
      return;
    }
    setEditingVariantId(null);
    showBanner("Variant SKU & price updated.");
    await loadOverview();
  };

  const handleToggleVariantStock = async (
    productId: string,
    variantId: string,
    inStock: boolean
  ) => {
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantUpdate: { id: variantId, inStock } }),
    });
    if (res.ok) {
      showBanner(`SKU stock marked ${inStock ? "In Stock" : "Out of Stock"}.`);
      await loadOverview();
    }
  };

  const handleAddVariant = async (e: React.FormEvent, productId: string) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        addVariant: {
          sku: draftSku,
          label: `${draftColorName} • ${draftSize}`,
          size: draftSize,
          colorName: draftColorName,
          colorHex: draftColorHex,
          priceInr: Number(draftPrice) || 499,
          costPriceInr: Number(draftCost) || 250,
        },
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Could not add SKU");
      return;
    }
    setDraftSku("");
    setVariantDraftFor(null);
    showBanner("Variant SKU added.");
    await loadOverview();
  };

  const handleDeleteProduct = async (productId: string, name: string) => {
    const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
    const json = (await res.json()) as { archived?: boolean };
    if (res.ok) {
      showBanner(
        json.archived
          ? `"${name}" has past orders, so it was safely archived (hidden from storefront).`
          : `"${name}" deleted.`
      );
      await loadOverview();
    }
  };

  const handleSyncMerchFactory = async () => {
    const res = await fetch("/api/admin/products/sync", { method: "POST" });
    const json = (await res.json()) as {
      dryRun?: boolean;
      mappedSkus?: number;
      synced?: number;
      updatedVariants?: number;
      message?: string;
      error?: string;
    };
    if (!res.ok) {
      showBanner(json.error || "Merch Factory sync failed");
      return;
    }
    showBanner(
      json.dryRun
        ? json.message || `Dry-run active (${json.mappedSkus} SKUs ready).`
        : `Synced ${json.synced} products (${json.updatedVariants} SKUs updated).`
    );
    await loadOverview();
  };

  const handleRetryOrder = async (orderRef: string) => {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderRef)}/retry`, {
      method: "POST",
    });
    const json = (await res.json()) as { error?: string; bulkApproved?: boolean };
    if (!res.ok) {
      showBanner(json.error || "Retry failed");
    } else {
      showBanner(
        json.bulkApproved
          ? `Bulk order ${orderRef} approved & moved to production.`
          : `Order ${orderRef} submitted to Merch Factory.`
      );
    }
    await loadOverview();
  };

  const handleRetryAllFailed = async () => {
    const res = await fetch("/api/admin/orders/retry-all", { method: "POST" });
    const json = (await res.json()) as { attempted: number; succeeded: number; failed: number };
    showBanner(`Retried ${json.attempted} orders: ${json.succeeded} succeeded, ${json.failed} failed.`);
    await loadOverview();
  };

  const handleResolveAlert = async (alertId: string) => {
    const res = await fetch(`/api/admin/alerts/${alertId}`, { method: "PATCH" });
    if (res.ok) await loadOverview();
  };

  const handleSimulateOrderWebhook = async (orderRef: string, stage: "shipped" | "delivered") => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderRef)}/simulate-webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    if (res.ok) {
      showBanner(`Simulated ${stage} webhook for ${orderRef}.`);
      await loadOverview();
    }
  };

  const handleCancelOrder = async (orderRef: string) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderRef)}/cancel`, {
      method: "POST",
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showBanner(json.error || "Could not cancel order");
    } else {
      showBanner(`Order ${orderRef} cancelled.`);
    }
    await loadOverview();
  };

  const handleUpdateReturnStatus = async (returnId: string, status: string) => {
    const res = await fetch(`/api/admin/returns/${returnId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showBanner(`Claim marked ${status.replace(/_/g, " ")} & customer notified.`);
      await loadOverview();
    }
  };

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <form
          onSubmit={handleLogin}
          className="rounded-3xl border border-[#E7E0D6] bg-white p-8 shadow-sm space-y-5"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1C1917] text-white">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#1C1917]">Admin Console</h1>
              <p className="text-xs text-[#78716C]">Vibears Gifts Operations &amp; Catalog</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
              Admin Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD"
              className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          {loginError && (
            <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
          >
            {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In to Admin"}
          </button>
        </form>
      </div>
    );
  }

  const filteredOrders = (data?.orders || []).filter((o) => {
    const matchesFilter =
      orderFilter === "ALL" ||
      (orderFilter === "ATTENTION" &&
        (o.status === "FULFILLMENT_FAILED" || o.status === "BULK_REVIEW_REQUIRED")) ||
      o.status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.orderRef.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q);
    return matchesFilter && matchesQuery;
  });

  const handleCopyDealDigest = async () => {
    const siteUrl = data?.configStatus.siteUrl || "https://gifts.vibears.in";
    const activeDeals = (data?.partnerDeals || []).filter((d) => d.active).slice(0, 6);
    if (activeDeals.length === 0) {
      showBanner("No active EarnKaro deals to copy yet.");
      return;
    }
    const lines = activeDeals.map((d, i) => {
      const tag =
        d.offerPriceInr > 0
          ? `@ ₹${d.offerPriceInr}${d.mrpInr ? ` (MRP ₹${d.mrpInr})` : ""}`
          : d.badgeText || "Top Offer";
      return `${i + 1}. ${d.title} ${tag}\n👉 ${siteUrl}/go/${d.slug}`;
    });
    const digest = `🔥 Today's Top Gift & Shopping Deals on Vibears Gifts:\n\n${lines.join("\n\n")}\n\n✨ All Deals: ${siteUrl}/deals`;
    try {
      await navigator.clipboard.writeText(digest);
      showBanner("Copied ready-to-post WhatsApp/Telegram daily deals digest!");
    } catch {
      showBanner("Digest prepared in console.");
    }
  };

  const handleCopyWhatsAppLeads = async () => {
    const numbers = (data?.leads || [])
      .filter((l) => l.channel === "WHATSAPP")
      .map((l) => l.contact);
    if (numbers.length === 0) {
      showBanner("No WhatsApp subscribers yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(numbers.join(", "));
      showBanner(`Copied ${numbers.length} WhatsApp numbers.`);
    } catch {
      showBanner("Copy failed.");
    }
  };

  const hasFailedOrders = (data?.orders || []).some((o) => o.status === "FULFILLMENT_FAILED");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-[#E7E0D6] bg-white p-6 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
              Vibears Gifts — Admin Operations
            </h1>
            {data?.configStatus && (
              <span
                className={`rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold ${
                  data.configStatus.dryRun
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                }`}
              >
                {data.configStatus.dryRun ? "DRY-RUN MODE" : "LIVE MERCH FACTORY"}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#78716C]">
            1-click Merch Factory importer, margin tracking, order retries, print slips &amp; damage
            claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncMerchFactory}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#C2410C]" />
            Sync SKUs
          </button>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Refresh"}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#57534E] hover:text-red-700 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Critical Operational Alerts (e.g., 402 INSUFFICIENT_BALANCE) */}
      {(data?.alerts || []).map((alert) => (
        <div
          key={alert.id}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-xs text-red-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-700" />
            <div>
              <p className="font-bold">
                [{alert.code}] {alert.title}
                {alert.orderRef ? ` (${alert.orderRef})` : ""}
              </p>
              <p className="mt-0.5 text-red-800">{alert.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleResolveAlert(alert.id)}
            className="rounded-full bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 shrink-0 cursor-pointer"
          >
            Mark Resolved
          </button>
        </div>
      ))}

      {toast && (
        <div className="rounded-2xl border border-[#C2410C]/30 bg-[#FFF7ED] px-4 py-3 text-xs font-semibold text-[#9A3412]">
          {toast}
        </div>
      )}

      {/* KPI Strip */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4">
            <span className="text-xs text-[#78716C]">Gross Order Value</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#1C1917]">
              ₹{data.summary.totalRevenueInr.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4">
            <span className="text-xs text-[#78716C]">Est. Net Margin</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#047857]">
              ₹{data.summary.totalMarginInr.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4">
            <span className="text-xs text-[#78716C]">Total Orders</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#1C1917]">
              {data.summary.totalOrders}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4">
            <span className="text-xs text-[#78716C]">Needs Attention</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#C2410C]">
              {data.summary.attentionOrdersCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4">
            <span className="text-xs text-[#78716C]">Open Damage Claims</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#1C1917]">
              {data.summary.openReturnsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4">
            <span className="text-xs text-[#78716C]">Active Products / SKUs</span>
            <p className="mt-1 font-serif text-2xl font-bold text-[#1C1917]">
              {data.summary.activeProductsCount} / {data.summary.totalSkusCount}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E7E0D6] pb-3">
        {[
          { id: "products", label: `Products & SKUs (${data?.products.length || 0})`, icon: Sparkles },
          { id: "deals", label: `EarnKaro Deals (${data?.partnerDeals?.length || 0})`, icon: Tag },
          { id: "orders", label: `Orders (${data?.orders.length || 0})`, icon: Package },
          { id: "returns", label: `Damage Claims (${data?.returns.length || 0})`, icon: AlertTriangle },
          { id: "affiliates", label: `Creator Affiliates (${data?.affiliates?.length || 0})`, icon: Users },
          { id: "leads", label: `Growth & Leads (${data?.leads?.length || 0})`, icon: BellRing },
          { id: "webhooks", label: `Webhooks & Health (${data?.webhooks.length || 0})`, icon: Webhook },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#1C1917] text-white"
                  : "border border-[#D6CFC4] bg-white text-[#44403C] hover:border-[#C2410C]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRODUCTS, IMPORTER & SKUs */}
      {activeTab === "products" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">
              Catalog Products &amp; Merch Factory Variant SKUs
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleOpenQikinkStarter}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2A9D8F] bg-white px-4 py-2 text-xs font-semibold text-[#115E59] hover:bg-[#F0FDFA] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {showQikinkStarter ? "Close Qikink Catalog" : "1-Click Qikink Catalog (₹121+ Mugs)"}
              </button>
              <button
                type="button"
                onClick={handleOpenImporter}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1C1917] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#C2410C]" />
                {showImporter ? "Close Importer" : "1-Click Merch Factory Importer"}
              </button>
              <button
                type="button"
                onClick={() => setShowNewProduct((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {showNewProduct ? "Close Form" : "Add Product & SKU"}
              </button>
            </div>
          </div>

          {/* 1-Click Qikink Starter Catalog */}
          {showQikinkStarter && (
            <div className="rounded-3xl border border-[#99F6E4] bg-[#F0FDFA] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                    Qikink Low-Cost Starter Catalog (Dynamic 300 DPI API)
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    Supports customer-uploaded photos &amp; live customizer PNGs automatically via
                    Qikink design_link.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="number"
                    min={10}
                    max={400}
                    value={qikinkMarkup}
                    onChange={(e) => setQikinkMarkup(e.target.value)}
                    className="w-20 rounded-xl border border-[#D6CFC4] bg-white px-3 py-1.5"
                  />
                  <span className="font-semibold text-[#57534E]">% markup</span>
                </div>
              </div>
              {loadingQikink ? (
                <p className="text-xs text-[#78716C]">Loading Qikink templates...</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-3">
                  {qikinkTemplates.map((tpl) => {
                    const estSell = Math.round(
                      tpl.costPriceInr * (1 + (Number(qikinkMarkup) || 120) / 100)
                    );
                    return (
                      <div
                        key={tpl.id}
                        className="rounded-2xl border border-[#CCFBF1] bg-white p-4 flex flex-col justify-between space-y-3 text-xs"
                      >
                        <div>
                          <span className="rounded-full bg-[#CCFBF1] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#115E59]">
                            QIKINK • {tpl.category}
                          </span>
                          <p className="mt-2 font-serif text-base font-bold text-[#1C1917]">
                            {tpl.name}
                          </p>
                          <p className="mt-1 text-[#57534E]">{tpl.description}</p>
                          <p className="mt-2 font-mono text-[11px] text-[#78716C]">
                            Cost ₹{tpl.costPriceInr} → Sell ~₹{estSell} • SKU {tpl.defaultSku}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={tpl.alreadyMapped}
                          onClick={() => handleImportQikinkTemplate(tpl.id, tpl.name)}
                          className="rounded-full bg-[#115E59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                        >
                          {tpl.alreadyMapped ? "Already in Catalog" : "Add Qikink Product"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 1-Click Merch Factory Importer */}
          {showImporter && (
            <div className="rounded-3xl border border-[#DFCBB2] bg-[#FAF7F2] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                    Import Unmapped Merch Factory Templates
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    Choose target category, print preset, and markup % to publish in 1 click.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <select
                    value={importCategory}
                    onChange={(e) => setImportCategory(e.target.value)}
                    className="rounded-xl border border-[#D6CFC4] bg-white px-3 py-1.5"
                  >
                    <option value="BIRTHDAY">BIRTHDAY</option>
                    <option value="CORPORATE">CORPORATE</option>
                    <option value="FESTIVAL">FESTIVAL</option>
                    <option value="COUPLE">COUPLE</option>
                  </select>
                  <select
                    value={importMethod}
                    onChange={(e) => setImportMethod(e.target.value)}
                    className="rounded-xl border border-[#D6CFC4] bg-white px-3 py-1.5"
                  >
                    <option value="SUBLIMATION">SUBLIMATION</option>
                    <option value="DTG_EMBROIDERY">DTG_EMBROIDERY</option>
                    <option value="LASER_ENGRAVING">LASER_ENGRAVING</option>
                  </select>
                  <input
                    type="number"
                    min={50}
                    max={10000}
                    value={importBaseCost}
                    onChange={(e) => setImportBaseCost(e.target.value)}
                    className="w-24 rounded-xl border border-[#D6CFC4] bg-white px-3 py-1.5"
                    title="Base Cost INR (from Merch Factory Rates)"
                  />
                  <span className="self-center font-semibold text-[#57534E]">₹ cost</span>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={importMarkup}
                    onChange={(e) => setImportMarkup(e.target.value)}
                    className="w-20 rounded-xl border border-[#D6CFC4] bg-white px-3 py-1.5"
                    title="Markup %"
                  />
                  <span className="self-center font-semibold text-[#57534E]">% markup</span>
                </div>
              </div>

              {loadingImporter ? (
                <p className="text-xs text-[#78716C]">Fetching Merch Factory templates...</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-3">
                  {importCandidates.map((c) => {
                    const displayTitle = c.name || c.title || "Custom Merch Product";
                    const unitCost = c.variants[0]?.price_inr ?? (Number(importBaseCost) || 380);
                    const estSell = Math.round(unitCost * (1 + (Number(importMarkup) || 85) / 100));
                    return (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-[#E7E0D6] bg-white p-4 flex flex-col justify-between space-y-3 text-xs"
                      >
                        <div>
                          <p className="font-serif text-base font-bold text-[#1C1917]">
                            {displayTitle}
                          </p>
                          <p className="mt-1 text-[#57534E]">
                            {c.description || `${c.color ? `Color: ${c.color} • ` : ""}Sizes: ${c.variants.map((v) => v.size || v.sku).join(", ")}`}
                          </p>
                          <p className="mt-2 font-mono text-[11px] text-[#78716C]">
                            {c.variants.length} SKU(s) • Cost ₹{unitCost} → Sell ~₹{estSell}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={c.alreadyMapped}
                          onClick={() => handleImportCandidate(c)}
                          className="rounded-full bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-50 cursor-pointer"
                        >
                          {c.alreadyMapped ? "Already in Catalog" : "Import to Storefront"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {showNewProduct && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-3xl border border-[#C2410C]/30 bg-white p-6 space-y-4 shadow-xs"
            >
              <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                Add New Customizable Product (300 DPI Preset Auto-Applied)
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  required
                  type="text"
                  placeholder="Product Name"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder="Short Tagline"
                  value={newProdTagline}
                  onChange={(e) => setNewProdTagline(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm"
                />
                <select
                  value={newProdCategory}
                  onChange={(e) => setNewProdCategory(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] bg-white px-3.5 py-2 text-sm"
                >
                  <option value="BIRTHDAY">Category: BIRTHDAY</option>
                  <option value="CORPORATE">Category: CORPORATE</option>
                  <option value="FESTIVAL">Category: FESTIVAL</option>
                  <option value="COUPLE">Category: COUPLE</option>
                </select>
                <select
                  value={newProdMethod}
                  onChange={(e) => setNewProdMethod(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] bg-white px-3.5 py-2 text-sm"
                >
                  <option value="SUBLIMATION">Sublimation (2400×1050 @ 300 DPI)</option>
                  <option value="DTG_EMBROIDERY">DTG &amp; Embroidery (3000×3600 @ 300 DPI)</option>
                  <option value="LASER_ENGRAVING">Laser Engraving (1800×1200 @ 300 DPI)</option>
                </select>
                <select
                  value={newProdSupplier}
                  onChange={(e) => setNewProdSupplier(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] bg-white px-3.5 py-2 text-sm"
                >
                  <option value="MERCH_FACTORY">Supplier: Merch Factory</option>
                  <option value="QIKINK">Supplier: Qikink</option>
                </select>
                <input
                  required
                  type="number"
                  min={1}
                  placeholder="Selling Price (INR)"
                  value={newProdPrice}
                  onChange={(e) => setNewProdPrice(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  min={1}
                  placeholder="Base Cost (INR)"
                  value={newProdCost}
                  onChange={(e) => setNewProdCost(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder="Merch Factory SKU"
                  value={newProdSku}
                  onChange={(e) => setNewProdSku(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 font-mono text-xs"
                />
                <input
                  type="text"
                  placeholder="Size"
                  value={newProdSize}
                  onChange={(e) => setNewProdSize(e.target.value)}
                  className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Color Name"
                    value={newProdColorName}
                    onChange={(e) => setNewProdColorName(e.target.value)}
                    className="flex-1 rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="color"
                    value={newProdColorHex}
                    onChange={(e) => setNewProdColorHex(e.target.value)}
                    className="h-10 w-12 rounded-lg border border-[#D6CFC4] cursor-pointer"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#1C1917] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                Save Product to Storefront
              </button>
            </form>
          )}

          <div className="space-y-4">
            {(data?.products || []).map((product) => (
              <div
                key={product.id}
                className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          product.supplier === "QIKINK"
                            ? "bg-teal-100 text-teal-800"
                            : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {product.supplier}
                      </span>
                      <span className="rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A3412]">
                        {product.category}
                      </span>
                      <span className="font-mono text-[11px] text-[#78716C]">
                        {product.printMethod} • {product.printWidthPx}×{product.printHeightPx}@
                        {product.printDpi}dpi
                      </span>
                      {!product.active && (
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
                          HIDDEN
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-serif text-lg font-bold text-[#1C1917]">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#57534E]">{product.tagline}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/gifts/${product.slug}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C]"
                    >
                      Preview
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleStartEditProduct(product)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleProductField(product.id, { active: !product.active })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                    >
                      {product.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {product.active ? "Visible" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setVariantDraftFor(variantDraftFor === product.id ? null : product.id)
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add SKU
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product.id, product.name)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {editingProductId === product.id && (
                  <form
                    onSubmit={(e) => handleSaveEditProduct(e, product.id)}
                    className="rounded-xl bg-[#FAF7F2] border border-[#DFCBB2] p-4 space-y-3 text-xs"
                  >
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        required
                        type="text"
                        placeholder="Product Name"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 font-semibold"
                      />
                      <input
                        required
                        type="text"
                        placeholder="Tagline"
                        value={editTagline}
                        onChange={(e) => setEditTagline(e.target.value)}
                        className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5"
                      >
                        <option value="BIRTHDAY">BIRTHDAY</option>
                        <option value="CORPORATE">CORPORATE</option>
                        <option value="FESTIVAL">FESTIVAL</option>
                        <option value="COUPLE">COUPLE</option>
                      </select>
                      <div className="flex gap-2">
                        <input
                          required
                          type="number"
                          min={1}
                          value={editBasePrice}
                          onChange={(e) => setEditBasePrice(e.target.value)}
                          className="w-24 rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5"
                          title="Starting Price INR"
                        />
                        <select
                          value={editSupplier}
                          onChange={(e) => setEditSupplier(e.target.value)}
                          className="flex-1 rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5"
                        >
                          <option value="MERCH_FACTORY">MERCH_FACTORY</option>
                          <option value="QIKINK">QIKINK</option>
                        </select>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Customer-facing product description"
                      className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-full bg-[#1C1917] px-4 py-1.5 font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProductId(null)}
                        className="rounded-full border border-[#D6CFC4] bg-white px-4 py-1.5 font-semibold text-[#57534E] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {variantDraftFor === product.id && (
                  <form
                    onSubmit={(e) => handleAddVariant(e, product.id)}
                    className="grid gap-2.5 sm:grid-cols-7 rounded-xl bg-[#FAF7F2] border border-[#E7E0D6] p-3"
                  >
                    <input
                      required
                      type="text"
                      placeholder="New SKU"
                      value={draftSku}
                      onChange={(e) => setDraftSku(e.target.value)}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      required
                      type="text"
                      placeholder="Size"
                      value={draftSize}
                      onChange={(e) => setDraftSize(e.target.value)}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      required
                      type="text"
                      placeholder="Color Name"
                      value={draftColorName}
                      onChange={(e) => setDraftColorName(e.target.value)}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="color"
                      value={draftColorHex}
                      onChange={(e) => setDraftColorHex(e.target.value)}
                      className="h-8 w-full rounded-lg border border-[#D6CFC4] bg-white"
                    />
                    <input
                      required
                      type="number"
                      min={1}
                      placeholder="Sell INR"
                      value={draftPrice}
                      onChange={(e) => setDraftPrice(e.target.value)}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      required
                      type="number"
                      min={1}
                      placeholder="Cost INR"
                      value={draftCost}
                      onChange={(e) => setDraftCost(e.target.value)}
                      className="rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                    >
                      Save SKU
                    </button>
                  </form>
                )}

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {product.variants.map((v) =>
                    editingVariantId === v.id ? (
                      <form
                        key={v.id}
                        onSubmit={(e) => handleSaveEditVariant(e, product.id, v.id)}
                        className="rounded-xl border border-[#C2410C] bg-[#FFF7ED] p-3 text-xs space-y-2"
                      >
                        <input
                          required
                          type="text"
                          value={editVarSku}
                          onChange={(e) => setEditVarSku(e.target.value)}
                          placeholder="Supplier SKU"
                          className="w-full rounded-lg border border-[#D6CFC4] bg-white px-2.5 py-1 font-mono text-[11px]"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            required
                            type="text"
                            value={editVarLabel}
                            onChange={(e) => setEditVarLabel(e.target.value)}
                            placeholder="Label"
                            className="rounded-lg border border-[#D6CFC4] bg-white px-2 py-1"
                          />
                          <input
                            required
                            type="number"
                            min={1}
                            value={editVarPrice}
                            onChange={(e) => setEditVarPrice(e.target.value)}
                            title="Sell Price INR"
                            className="rounded-lg border border-[#D6CFC4] bg-white px-2 py-1"
                          />
                          <input
                            required
                            type="number"
                            min={1}
                            value={editVarCost}
                            onChange={(e) => setEditVarCost(e.target.value)}
                            title="Cost INR"
                            className="rounded-lg border border-[#D6CFC4] bg-white px-2 py-1"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="rounded-full bg-[#1C1917] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Save SKU
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingVariantId(null)}
                            className="text-[11px] text-[#57534E] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-xl border border-[#EFE9DF] bg-[#FAF7F2] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: v.colorHex }}
                          />
                          <div className="truncate">
                            <p className="font-semibold text-[#1C1917] truncate">{v.label}</p>
                            <p className="font-mono text-[10px] text-[#78716C]">
                              {v.sku} • Cost ₹{v.costPriceInr}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono font-bold text-[#1C1917]">₹{v.priceInr}</span>
                          <button
                            type="button"
                            onClick={() => handleStartEditVariant(v)}
                            title="Edit SKU & Price"
                            className="rounded-full p-1 text-[#57534E] hover:text-[#C2410C] cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVariantStock(product.id, v.id, !v.inStock)}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                              v.inStock
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {v.inStock ? "In Stock" : "Out"}
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS & RETRIES */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "ALL", label: "All" },
                { id: "ATTENTION", label: "Needs Attention" },
                { id: "PROCESSING", label: "Processing" },
                { id: "SHIPPED", label: "Shipped" },
                { id: "DELIVERED", label: "Delivered" },
                { id: "CANCELLED", label: "Cancelled" },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setOrderFilter(pill.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    orderFilter === pill.id
                      ? "bg-[#C2410C] text-white"
                      : "border border-[#D6CFC4] bg-white text-[#44403C]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
              {hasFailedOrders && (
                <button
                  type="button"
                  onClick={handleRetryAllFailed}
                  className="rounded-full bg-[#1C1917] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                >
                  Retry All Failed
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                type="text"
                placeholder="Search order ref, name, phone..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="w-full rounded-full border border-[#D6CFC4] bg-white py-2 pl-9 pr-3 text-xs focus:border-[#C2410C] focus:outline-none"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#78716C]">
              No matching orders yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const expanded = expandedOrderId === order.id;
                const addr = JSON.parse(order.shippingAddressJson) as {
                  line1?: string;
                  city?: string;
                  state?: string;
                  pincode?: string;
                };
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#C2410C]">
                            {order.orderRef}
                          </span>
                          <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            {order.status}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                              order.supplier === "QIKINK"
                                ? "bg-teal-100 text-teal-800"
                                : "bg-orange-100 text-orange-800"
                            }`}
                          >
                            {order.supplier}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                            Margin ₹{order.netMarginInr}
                          </span>
                          <span className="text-xs text-[#57534E]">
                            {order.customerName} ({order.customerPhone}) • {addr.city}{" "}
                            {addr.pincode}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#78716C]">
                          ₹{order.orderValueInr} • {order.paymentMethod.toUpperCase()} • Courier:{" "}
                          {order.courierName || order.courierRule}
                          {order.awbNumber ? ` • AWB: ${order.awbNumber}` : ""}
                        </p>
                        {order.lastErrorMessage && (
                          <p className="mt-1 text-xs font-medium text-red-700">
                            {order.lastErrorCode}: {order.lastErrorMessage}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(order.status === "FULFILLMENT_FAILED" ||
                          order.status === "BULK_REVIEW_REQUIRED") && (
                          <button
                            type="button"
                            onClick={() => handleRetryOrder(order.orderRef)}
                            className="rounded-full bg-[#C2410C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
                          >
                            {order.status === "BULK_REVIEW_REQUIRED"
                              ? "Approve Bulk Order"
                              : "Retry MF Submit"}
                          </button>
                        )}
                        {data?.configStatus.dryRun && order.status === "PROCESSING" && (
                          <button
                            type="button"
                            onClick={() => handleSimulateOrderWebhook(order.orderRef, "shipped")}
                            className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                          >
                            <Truck className="h-3 w-3" />
                            Sim Ship
                          </button>
                        )}
                        {!["SHIPPED", "DELIVERED", "CANCELLED"].includes(order.status) && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.orderRef)}
                            className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <Link
                          href={`/admin/orders/${order.orderRef}/slip`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C]"
                        >
                          <Printer className="h-3 w-3" />
                          Slip
                        </Link>
                        <Link
                          href={`/orders/${order.orderRef}`}
                          className="rounded-full border border-[#D6CFC4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C]"
                        >
                          Tracker
                        </Link>
                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(expanded ? null : order.id)}
                          className="rounded-full bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#44403C] cursor-pointer"
                        >
                          {expanded ? "Hide Specs" : "Print Specs"}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="border-t border-[#F2ECE3] pt-3 grid gap-3 sm:grid-cols-2">
                        {order.items.map((item) => {
                          const custom = JSON.parse(item.customizationJson) as {
                            customName?: string;
                            quote?: string;
                            fontFamily?: string;
                            photoUrl?: string | null;
                            greetingCardMessage?: string;
                            printReadySpec?: string;
                            printReadyExportUrl?: string | null;
                          };
                          return (
                            <div
                              key={item.id}
                              className="flex gap-3 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3 text-xs"
                            >
                              {custom.photoUrl && (
                                <a href={custom.photoUrl} target="_blank" rel="noreferrer">
                                  <NextImage
                                    src={custom.photoUrl}
                                    alt={item.productName}
                                    width={56}
                                    height={56}
                                    unoptimized
                                    className="h-14 w-14 rounded-lg object-cover border border-[#D6CFC4]"
                                  />
                                </a>
                              )}
                              <div className="space-y-1">
                                <p className="font-semibold text-[#1C1917]">
                                  {item.productName} × {item.quantity}
                                </p>
                                <p className="font-mono text-[10px] text-[#78716C]">
                                  {item.sku} • {custom.printReadySpec}
                                </p>
                                <p>
                                  Text: <strong>{custom.customName}</strong>
                                  {custom.quote ? ` — "${custom.quote}"` : ""}
                                </p>
                                {custom.greetingCardMessage && (
                                  <p className="text-[#57534E]">
                                    Card: &ldquo;{custom.greetingCardMessage}&rdquo;
                                  </p>
                                )}
                                {custom.printReadyExportUrl && (
                                  <a
                                    href={custom.printReadyExportUrl}
                                    download
                                    className="inline-flex items-center gap-1 rounded-full bg-[#C2410C] px-2.5 py-1 text-[10px] font-semibold text-white"
                                  >
                                    <Download className="h-3 w-3" />
                                    300 DPI Composite PNG
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DAMAGE & RETURN CLAIMS */}
      {activeTab === "returns" && (
        <div className="space-y-4">
          {data?.returns.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#78716C]">
              No damage or replacement claims submitted yet.
            </div>
          ) : (
            (data?.returns || []).map((claim) => {
              const photos = JSON.parse(claim.damagePhotoUrlsJson) as string[];
              return (
                <div
                  key={claim.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/orders/${claim.order.orderRef}`}
                        className="font-mono text-xs font-bold text-[#C2410C] hover:underline"
                      >
                        {claim.order.orderRef}
                      </Link>
                      <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        {claim.status}
                      </span>
                      <span className="text-xs text-[#57534E]">
                        {claim.order.customerName} • {claim.order.customerPhone}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#1C1917]">{claim.reason}</p>
                    {claim.notes && <p className="text-xs text-[#57534E]">{claim.notes}</p>}
                    <div className="flex flex-wrap gap-2">
                      {photos.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noreferrer">
                          <NextImage
                            src={url}
                            alt="Damage evidence"
                            width={64}
                            height={64}
                            unoptimized
                            className="h-16 w-16 rounded-lg object-cover border border-[#D6CFC4]"
                          />
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {["UNDER_REVIEW", "REPLACEMENT_APPROVED", "REFUNDED"].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleUpdateReturnStatus(claim.id, status)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                          claim.status === status
                            ? "bg-[#C2410C] text-white"
                            : "border border-[#D6CFC4] bg-white text-[#1C1917] hover:border-[#C2410C]"
                        }`}
                      >
                        {status.replace(/_/g, " ")}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: WEBHOOKS & HEALTH */}
      {activeTab === "webhooks" && (
        <div className="space-y-6">
          {data?.configStatus && (
            <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#1C1917] flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#C2410C]" />
                Production Readiness Checklist
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 text-xs">
                <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3">
                  <span className="text-[#78716C]">MF_API_KEY</span>
                  <p className="mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        data.configStatus.mfApiKeySet ? "text-emerald-600" : "text-amber-600"
                      }`}
                    />
                    {data.configStatus.mfApiKeySet ? "Configured" : "Dry-run"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3">
                  <span className="text-[#78716C]">MF_WEBHOOK_SECRET</span>
                  <p className="mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        data.configStatus.webhookSecretSet ? "text-emerald-600" : "text-red-600"
                      }`}
                    />
                    {data.configStatus.webhookSecretSet ? "Configured" : "Missing"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3">
                  <span className="text-[#78716C]">Qikink API</span>
                  <p className="mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        data.configStatus.qikinkSet ? "text-emerald-600" : "text-amber-600"
                      }`}
                    />
                    {data.configStatus.qikinkSet
                      ? `${data.configStatus.qikinkEnv.toUpperCase()} (${data.configStatus.qikinkDryRun ? "Dry-run" : "Live"})`
                      : "Dry-run"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3">
                  <span className="text-[#78716C]">Razorpay Keys</span>
                  <p className="mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        data.configStatus.razorpaySet ? "text-emerald-600" : "text-amber-600"
                      }`}
                    />
                    {data.configStatus.razorpaySet ? "Live Checkout" : "Test Dry-run"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3">
                  <span className="text-[#78716C]">NEXT_PUBLIC_SITE_URL</span>
                  <p className="mt-1 font-mono font-semibold truncate">{data.configStatus.siteUrl}</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3">
                  <span className="text-[#78716C]">Fulfillment Mode</span>
                  <p className="mt-1 font-semibold">
                    {data.configStatus.dryRun ? "Dry-Run Simulation" : "Live Merch Factory"}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {(data?.webhooks || []).length === 0 ? (
              <div className="rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#78716C]">
                No HMAC-signed webhook events received yet.
              </div>
            ) : (
              (data?.webhooks || []).map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-white p-4 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                        {evt.eventType}
                      </span>
                      <span className="font-mono text-[#78716C]">{evt.eventKey}</span>
                    </div>
                    <span className="text-[#78716C]">
                      {new Date(evt.processedAt).toLocaleString()}
                    </span>
                  </div>
                  <pre className="overflow-x-auto rounded-xl bg-[#FAF7F2] p-2.5 font-mono text-[11px] text-[#44403C]">
                    {evt.payloadJson}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: AFFILIATES & PAYOUTS */}
      {activeTab === "affiliates" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#1C1917]">
                Add Creator / Affiliate Partner
              </h2>
              <p className="text-xs text-[#57534E]">
                Creators get a unique <span className="font-mono">?ref=CODE</span> link with custom
                commission and buyer discount percentages.
              </p>
            </div>

            <form onSubmit={handleCreateAffiliate} className="grid gap-3 md:grid-cols-4">
              <input
                required
                type="text"
                placeholder="Partner Name"
                value={affName}
                onChange={(e) => setAffName(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={affEmail}
                onChange={(e) => setAffEmail(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs"
              />
              <input
                required
                type="tel"
                placeholder="WhatsApp / Phone"
                value={affPhone}
                onChange={(e) => setAffPhone(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Code (e.g. RIYA10)"
                value={affCode}
                onChange={(e) => setAffCode(e.target.value.toUpperCase())}
                className="rounded-xl border border-[#D6CFC4] px-3 py-2 font-mono text-xs uppercase"
              />
              <input
                type="text"
                placeholder="UPI ID (optional)"
                value={affUpi}
                onChange={(e) => setAffUpi(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={affCommission}
                  onChange={(e) => setAffCommission(e.target.value)}
                  className="w-20 rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <span className="text-xs text-[#57534E]">% Commission</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={affDiscount}
                  onChange={(e) => setAffDiscount(e.target.value)}
                  className="w-20 rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs"
                />
                <span className="text-xs text-[#57534E]">% Buyer Discount</span>
              </div>
              <button
                type="submit"
                disabled={creatingAff}
                className="rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
              >
                {creatingAff ? "Creating..." : "Create Partner"}
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {(data?.affiliates || []).length === 0 ? (
              <div className="rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#78716C]">
                No affiliates yet. Creators can also self-register at{" "}
                <Link href="/affiliates" className="text-[#C2410C] font-semibold hover:underline">
                  /affiliates
                </Link>
                .
              </div>
            ) : (
              (data?.affiliates || []).map((aff) => (
                <div
                  key={aff.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-base font-bold text-[#1C1917]">
                          {aff.name}
                        </span>
                        <span className="rounded-full bg-[#FFF7ED] border border-[#FED7AA] px-2.5 py-0.5 font-mono font-bold text-[#C2410C]">
                          {aff.code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            aff.active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          {aff.active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <p className="text-[#57534E]">
                        {aff.email} • {aff.phone}
                        {aff.upiId ? ` • UPI: ${aff.upiId}` : ""} • {aff.commissionPercent}% earn /{" "}
                        {aff.discountPercent}% buyer discount
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyAffiliateLink(aff.code)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] bg-[#FAF7F2] px-3 py-1.5 font-semibold hover:border-[#C2410C] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy ?ref Link
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleAffiliate(aff)}
                        className="rounded-full border border-[#D6CFC4] px-3 py-1.5 font-semibold hover:border-[#1C1917] cursor-pointer"
                      >
                        {aff.active ? "Pause" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (payoutForId === aff.id) {
                            setPayoutForId(null);
                          } else {
                            setPayoutForId(aff.id);
                            setPayoutAmount(String(Math.max(0, aff.balanceDueInr)));
                            setPayoutNote(`UPI payout for ${aff.code}`);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#1C1917] px-3 py-1.5 font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Record Payout
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                    <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                      <span className="text-[11px] text-[#78716C]">Clicks</span>
                      <p className="font-bold text-[#1C1917]">{aff.totalClicks}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                      <span className="text-[11px] text-[#78716C]">Orders</span>
                      <p className="font-bold text-[#1C1917]">{aff.totalOrders}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                      <span className="text-[11px] text-[#78716C]">Pending</span>
                      <p className="font-bold text-amber-700">₹{aff.pendingInr}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                      <span className="text-[11px] text-[#78716C]">Approved</span>
                      <p className="font-bold text-emerald-700">₹{aff.approvedInr}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                      <span className="text-[11px] text-[#78716C]">Paid</span>
                      <p className="font-bold text-[#1C1917]">₹{aff.totalPaidInr}</p>
                    </div>
                    <div className="rounded-xl bg-[#FFF7ED] border border-[#FED7AA] p-2.5">
                      <span className="text-[11px] text-[#9A3412]">Balance Due</span>
                      <p className="font-bold text-[#C2410C]">₹{aff.balanceDueInr}</p>
                    </div>
                  </div>

                  {payoutForId === aff.id && (
                    <form
                      onSubmit={(e) => handleRecordPayout(e, aff.id)}
                      className="flex flex-wrap items-center gap-2 rounded-xl bg-[#FAF7F2] border border-[#E7E0D6] p-3"
                    >
                      <input
                        required
                        type="number"
                        min={1}
                        placeholder="Amount INR"
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
                        className="w-28 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        required
                        type="text"
                        placeholder="UPI / UTR Reference Note"
                        value={payoutNote}
                        onChange={(e) => setPayoutNote(e.target.value)}
                        className="flex-1 min-w-[200px] rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        Save Payout
                      </button>
                    </form>
                  )}

                  {aff.payouts.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {aff.payouts.map((p) => (
                        <span
                          key={p.id}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] text-emerald-800"
                        >
                          Paid ₹{p.amountInr} · {p.referenceNote}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: EARNKARO / PARTNER STORE DEALS */}
      {activeTab === "deals" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs text-emerald-950 space-y-1.5">
            <p className="font-bold text-sm">
              How EarnKaro / Flipkart / Amazon Partner Deals Work
            </p>
            <p className="text-emerald-900 leading-relaxed">
              1. Generate any product link on <span className="font-semibold">EarnKaro (Make Links)</span> and paste it below.{" "}
              2. It publishes immediately on{" "}
              <Link href="/deals" className="underline font-semibold">/deals</Link> and your Homepage.{" "}
              3. Buyers click <span className="font-mono font-semibold">/go/slug</span> (auto-counting clicks here) and purchase on Flipkart/Amazon/Myntra — profit credits in your EarnKaro dashboard, and you can log confirmed profits here too.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#1C1917]">
                Bulk Paste EarnKaro Links (1-Click Auto-Import)
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Paste multiple links (<span className="font-mono">https://fktr.in/...</span>,{" "}
                <span className="font-mono">https://myntr.it/...</span>,{" "}
                <span className="font-mono">https://bitli.in/...</span>) — automatically resolves
                titles, photos, discounts, and prices while skipping duplicates.
              </p>
            </div>
            <form onSubmit={handleBulkImportDeals} className="space-y-3">
              <textarea
                rows={4}
                required
                placeholder="Paste one EarnKaro URL per line..."
                value={bulkUrlsText}
                onChange={(e) => setBulkUrlsText(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2 font-mono text-xs"
              />
              <button
                type="submit"
                disabled={importingDeals}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                {importingDeals ? "Fetching Deal Metadata..." : "Auto-Import EarnKaro Links"}
              </button>
            </form>
          </div>

          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">
              Add Single EarnKaro / Partner Store Deal
            </h2>
            <form onSubmit={handleCreatePartnerDeal} className="grid gap-3 md:grid-cols-3">
              <input
                required
                type="text"
                placeholder="Product Title (e.g. Boat Rockerz 450 Headphones)"
                value={dealTitle}
                onChange={(e) => setDealTitle(e.target.value)}
                className="md:col-span-2 rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />
              <select
                value={dealMerchant}
                onChange={(e) => setDealMerchant(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs"
              >
                {DEAL_MERCHANTS.map((m) => (
                  <option key={m} value={m}>
                    Store: {m}
                  </option>
                ))}
              </select>

              <input
                required
                type="url"
                placeholder="Paste EarnKaro Link (https://ekaro.in/... or https://amzn.to/...)"
                value={dealAffiliateUrl}
                onChange={(e) => setDealAffiliateUrl(e.target.value)}
                className="md:col-span-2 rounded-xl border border-[#D6CFC4] px-3.5 py-2 font-mono text-xs"
              />
              <select
                value={dealCategory}
                onChange={(e) => setDealCategory(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs"
              >
                {DEAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    Category: {c}
                  </option>
                ))}
              </select>

              <input
                required
                type="number"
                min={0}
                placeholder="Offer Price INR (0 = % Off / Card)"
                value={dealOfferPrice}
                onChange={(e) => setDealOfferPrice(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                placeholder="Original MRP INR (optional)"
                value={dealMrp}
                onChange={(e) => setDealMrp(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Badge (e.g. Upto 7% Profit / Top Pick)"
                value={dealBadgeText}
                onChange={(e) => setDealBadgeText(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />

              <input
                type="text"
                placeholder="Image URL (paste link or upload using button ->)"
                value={dealImageUrl}
                onChange={(e) => setDealImageUrl(e.target.value)}
                className="md:col-span-2 rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />
              <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D6CFC4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[#C2410C]" />
                {uploadingDealImg ? "Uploading..." : "Upload Product Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleDealImageUpload(f);
                  }}
                />
              </label>

              <input
                type="text"
                placeholder="Short Highlight / Gift Note (optional)"
                value={dealSubtitle}
                onChange={(e) => setDealSubtitle(e.target.value)}
                className="md:col-span-2 rounded-xl border border-[#D6CFC4] px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={creatingDeal}
                className="rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
              >
                {creatingDeal ? "Publishing..." : "Publish Partner Deal"}
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {(data?.partnerDeals || []).length === 0 ? (
              <div className="rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#78716C]">
                No EarnKaro partner deals added yet. Paste your first link above to go live!
              </div>
            ) : (
              (data?.partnerDeals || []).map((deal) => (
                <div
                  key={deal.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-bold text-blue-700">
                          {deal.merchant}
                        </span>
                        <span className="font-serif text-base font-bold text-[#1C1917]">
                          {deal.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            deal.active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          {deal.active ? "Live" : "Paused"}
                        </span>
                      </div>
                      <p className="text-[#57534E] font-mono break-all">
                        Tracked URL: /go/{deal.slug} → {deal.affiliateUrl}
                      </p>
                      <p className="text-[#57534E]">
                        {deal.offerPriceInr > 0 ? (
                          <>
                            Offer:{" "}
                            <span className="font-bold text-[#1C1917]">₹{deal.offerPriceInr}</span>
                            {deal.mrpInr ? ` (MRP ₹${deal.mrpInr})` : ""}
                          </>
                        ) : (
                          <span className="font-bold text-emerald-700">
                            {deal.badgeText || "Offer / Card Deal"}
                          </span>
                        )}{" "}
                        •{" "}
                        <span className="inline-flex items-center gap-1 font-semibold text-[#C2410C]">
                          <MousePointerClick className="h-3.5 w-3.5" /> {deal.clicks} clicks
                        </span>{" "}
                        • Logged Profit:{" "}
                        <span className="font-bold text-emerald-700">
                          ₹{deal.reportedProfitInr}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyDealLink(deal.slug)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] bg-[#FAF7F2] px-3 py-1.5 font-semibold hover:border-[#C2410C] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy /go Link
                      </button>
                      <a
                        href={`/go/${encodeURIComponent(deal.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 font-semibold hover:border-[#1C1917]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Test Redirect
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingDealId === deal.id) {
                            setEditingDealId(null);
                          } else {
                            setEditingDealId(deal.id);
                            setEditDealTitle(deal.title);
                            setEditDealUrl(deal.affiliateUrl);
                            setEditDealPrice(String(deal.offerPriceInr));
                            setEditDealMrp(deal.mrpInr ? String(deal.mrpInr) : "");
                            setEditDealImageUrl(deal.imageUrl || "");
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC4] px-3 py-1.5 font-semibold hover:border-[#1C1917] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setProfitDealId(profitDealId === deal.id ? null : deal.id)
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <Wallet className="h-3.5 w-3.5" /> + Log Profit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePartnerDeal(deal)}
                        className="rounded-full border border-[#D6CFC4] px-3 py-1.5 font-semibold hover:border-[#1C1917] cursor-pointer"
                      >
                        {deal.active ? "Pause" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePartnerDeal(deal.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingDealId === deal.id && (
                    <form
                      onSubmit={(e) => handleSaveEditDeal(e, deal.id)}
                      className="grid gap-2 md:grid-cols-5 rounded-xl bg-[#FAF7F2] border border-[#E7E0D6] p-3"
                    >
                      <input
                        required
                        type="text"
                        value={editDealTitle}
                        onChange={(e) => setEditDealTitle(e.target.value)}
                        placeholder="Title"
                        className="md:col-span-2 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        required
                        type="url"
                        value={editDealUrl}
                        onChange={(e) => setEditDealUrl(e.target.value)}
                        placeholder="EarnKaro URL"
                        className="md:col-span-2 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 font-mono text-xs"
                      />
                      <input
                        required
                        type="number"
                        value={editDealPrice}
                        onChange={(e) => setEditDealPrice(e.target.value)}
                        placeholder="Offer ₹"
                        className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        value={editDealMrp}
                        onChange={(e) => setEditDealMrp(e.target.value)}
                        placeholder="MRP ₹"
                        className="rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={editDealImageUrl}
                        onChange={(e) => setEditDealImageUrl(e.target.value)}
                        placeholder="Image URL"
                        className="md:col-span-3 rounded-lg border border-[#D6CFC4] bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#1C1917] px-3 py-1.5 font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                      >
                        Save Changes
                      </button>
                    </form>
                  )}

                  {profitDealId === deal.id && (
                    <form
                      onSubmit={(e) => handleLogDealProfit(e, deal.id)}
                      className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3"
                    >
                      <input
                        required
                        type="number"
                        min={1}
                        placeholder="Confirmed EarnKaro Profit (INR)"
                        value={profitAddAmount}
                        onChange={(e) => setProfitAddAmount(e.target.value)}
                        className="w-56 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        Add to Profit Log
                      </button>
                    </form>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: GROWTH, SUBSCRIBER LEADS & TRAFFIC AUTOMATIONS */}
      {activeTab === "leads" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1C1917]">
                  Traffic Automation &amp; Subscriber Leads
                </h2>
                <p className="text-xs text-[#57534E]">
                  Auto-captured WhatsApp &amp; Email deal subscribers plus 1-click channel broadcast
                  digest and Google Shopping feed links.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyDealDigest}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Top 6 Deals WhatsApp Post
                </button>
                <button
                  type="button"
                  onClick={handleCopyWhatsAppLeads}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy WhatsApp List
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E0D6] p-3.5">
                <span className="text-[#78716C]">Google Merchant Feed</span>
                <p className="mt-1 font-mono font-semibold text-[#1C1917]">/merchant-feed.xml</p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E0D6] p-3.5">
                <span className="text-[#78716C]">Search Console Sitemap</span>
                <p className="mt-1 font-mono font-semibold text-[#1C1917]">/sitemap-gifts.xml</p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E0D6] p-3.5">
                <span className="text-[#78716C]">Auto Budget SEO Pages</span>
                <p className="mt-1 font-semibold text-[#1C1917]">Under ₹299 / ₹499 / ₹999</p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E0D6] p-3.5">
                <span className="text-[#78716C]">Captured Subscribers</span>
                <p className="mt-1 font-serif text-lg font-bold text-[#C2410C]">
                  {data?.leads?.length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {(data?.leads || []).length === 0 ? (
              <div className="rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#78716C]">
                No subscribers yet. Visitors can sign up from the Deal Alerts banner on Homepage,{" "}
                <Link href="/deals" className="text-[#C2410C] font-semibold hover:underline">
                  /deals
                </Link>
                , and Budget pages.
              </div>
            ) : (
              (data?.leads || []).map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        lead.channel === "WHATSAPP"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {lead.channel}
                    </span>
                    <span className="font-mono font-semibold text-[#1C1917]">{lead.contact}</span>
                    <span className="rounded-full bg-[#FAF7F2] border border-[#E7E0D6] px-2 py-0.5 text-[11px] text-[#57534E]">
                      {lead.interest}
                    </span>
                  </div>
                  <div className="text-[#78716C]">
                    Page: {lead.sourcePage || "/"} • {new Date(lead.createdAt).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
