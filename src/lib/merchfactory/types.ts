export type PaymentMethod = "prepaid" | "cod";
export type CourierRule = "cheapest" | "fastest" | "best_rated" | (string & {});

export interface MfProductVariant {
  sku: string;
  title?: string;
  size?: string;
  color?: string;
  price_inr?: number;
  in_stock?: boolean;
}

export interface MfProduct {
  id: string;
  name?: string;
  title?: string;
  base_product?: string;
  color?: string;
  status?: string;
  description?: string;
  active?: boolean;
  variants: MfProductVariant[];
}

export interface MfProductsResponse {
  data: MfProduct[];
  has_more: boolean;
  next_cursor?: string | null;
}

export interface MfCourierQuote {
  courier_name: string;
  mode: "Air" | "Surface" | string;
  price_inr: number;
  estimated_days: number;
  rating: number;
}

export interface MfCouriersResponse {
  pincode: string;
  payment_method: PaymentMethod;
  city?: string;
  state?: string;
  couriers: MfCourierQuote[];
}

export interface MfShippingAddress {
  name: string;
  phone: string;
  email?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
}

export interface MfCreateOrderItem {
  sku: string;
  quantity: number;
}

export interface MfCreateOrderRequest {
  order_ref: string;
  payment_method: PaymentMethod;
  order_value: number;
  courier?: CourierRule;
  items: MfCreateOrderItem[];
  shipping_address: MfShippingAddress;
}

export interface MfOrderResponse {
  id: string;
  order_ref: string;
  status: string;
  duplicate?: boolean;
  courier_name?: string;
  awb_number?: string | null;
  tracking_url?: string | null;
  shipping_inr?: number;
  order_value?: number;
}

export type MfErrorCode =
  | "INSUFFICIENT_BALANCE"
  | "ORDER_IN_PROGRESS"
  | "SHIPPING_CHANGED"
  | "UNKNOWN_SKU"
  | "BULK_ORDER_NEEDS_REVIEW"
  | "RATE_LIMITED"
  | "PAYLOAD_TOO_LARGE"
  | "CONFIG_ERROR"
  | "NETWORK_ERROR"
  | "API_ERROR";

export class MerchFactoryError extends Error {
  readonly status: number;
  readonly code: MfErrorCode;
  readonly retryAfterSeconds?: number;
  readonly details?: unknown;

  constructor(params: {
    message: string;
    status: number;
    code: MfErrorCode;
    retryAfterSeconds?: number;
    details?: unknown;
  }) {
    super(params.message);
    this.name = "MerchFactoryError";
    this.status = params.status;
    this.code = params.code;
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.details = params.details;
  }
}

export interface MfWebhookPayload {
  id?: string;
  event: string;
  created_at?: string;
  data: {
    order_id?: string;
    order_ref?: string;
    status?: string;
    courier_name?: string;
    awb_number?: string;
    tracking_url?: string;
    sku?: string;
    in_stock?: boolean;
    reason?: string;
  };
}
