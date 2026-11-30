export type Language = 'en' | 'ja' | 'vi'
export type Channel = 'telegram' | 'facebook' | 'instagram' | 'shopify' | 'sms' | 'phone' | 'in_person' | 'email' | 'other'
export type InquiryStatus = 'open' | 'offered' | 'holding' | 'won' | 'lost' | 'passed'
export type PayMethod = 'zelle' | 'shopify' | 'cash' | 'card' | 'venmo' | 'paypal' | 'other'
export type PayKind = 'deposit' | 'payment' | 'refund'
export type OrderStatus = 'open' | 'paid' | 'packed' | 'shipped' | 'delivered' | 'cancelled'

export interface CustomerIn {
  name: string
  phone?: string | null
  email?: string | null
  language: Language
  handles: Record<string, string>
  city?: string | null
  tags: string[]
  notes?: string | null
}
export interface Customer extends CustomerIn {
  id: string
  code: string
  created_at: string
  order_count: number
  spent_usd: number
  open_inquiries: number
}

export interface Inquiry {
  id: string
  item_id: string
  customer_id: string
  customer_name: string | null
  item_variety: string | null
  channel: Channel
  message: string | null
  offer_usd: number | null
  status: InquiryStatus
  created_at: string
  updated_at: string
}

export interface HoldIn {
  customer_id: string
  deposit_usd: number
  method: PayMethod
  reference?: string | null
  until?: string | null
  note?: string | null
}

export interface Address {
  name?: string | null
  line1?: string | null
  line2?: string | null
  city?: string | null
  state?: string | null
  zip?: string | null
}
export interface LineIn {
  item_id: string
  quantity: number
  price_usd: number
}
export interface Line extends LineIn {
  variety: string | null
  kind: string | null
  cost_each_usd: number | null
  photo_url: string | null
}
export interface OrderCosts {
  shipping_label: number
  box: number
  fees: number
  other: number
}
export interface PaymentIn {
  amount_usd: number
  method: PayMethod
  kind: PayKind
  reference?: string | null
  note?: string | null
}
export interface Payment extends PaymentIn {
  id: string
  at: string
  by: string
  order_id: string | null
  customer_id: string
  item_id: string | null
}
export interface OrderIn {
  customer_id: string
  channel: Channel
  lines: LineIn[]
  shipping_charged_usd: number
  discount_usd: number
  pickup: boolean
  ship_to?: Address | null
  notes?: string | null
  override_hold?: boolean
}
export interface Order {
  id: string
  code: string
  customer_id: string
  customer_name: string | null
  customer_phone: string | null
  channel: Channel
  shopify_name: string | null
  status: OrderStatus
  lines: Line[]
  shipping_charged_usd: number
  discount_usd: number
  pickup: boolean
  ship_to: Address | null
  notes: string | null
  costs: OrderCosts
  payments: Payment[]
  total_usd: number
  paid_usd: number
  balance_usd: number
  fish_cost_usd: number
  profit_usd: number
  created_at: string
  updated_at: string
}
export interface CustomerDetail extends Customer {
  inquiries: Inquiry[]
  orders: Order[]
  holds: { item_id: string; variety: string; deposit_usd: number; until: string | null }[]
  unapplied_deposits_usd: number
}
export interface Summary {
  open_orders: number
  to_pack: number
  to_ship: number
  owed_usd: number
  open_inquiries: number
  holds: number
}
