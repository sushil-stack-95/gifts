export interface QikinkDesignSpec {
  design_code: string;
  design_link: string;
  mockup_link: string;
  width_inches?: string;
  height_inches?: string;
  placement_sku?: string;
}

export interface QikinkOrderItem {
  search_from_my_products: 0 | 1;
  quantity: string;
  price: string;
  sku: string;
  print_type_id?: number;
  designs?: QikinkDesignSpec[];
}

export interface QikinkCreateOrderInput {
  order_number: string;
  qikink_shipping?: "1" | "0";
  gateway: "PREPAID" | "COD";
  total_order_value: string;
  line_items: QikinkOrderItem[];
  shipping_address: {
    first_name: string;
    last_name?: string;
    address1: string;
    address2?: string;
    phone: string;
    email: string;
    city: string;
    province: string;
    zip: string;
    country_code: string;
  };
}

export interface QikinkCreateOrderResponse {
  order_id: string;
  order_number: string;
  status: string;
  dryRun: boolean;
  raw?: unknown;
}

export class QikinkError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 500, code = "QIKINK_API_ERROR") {
    super(message);
    this.name = "QikinkError";
    this.status = status;
    this.code = code;
  }
}
