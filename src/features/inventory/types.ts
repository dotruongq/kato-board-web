export type ItemKind = 'koi' | 'tosai'
export type Sex = 'female' | 'male' | 'unknown'
export type LocationKind = 'pond' | 'tank' | 'quarantine' | 'other'
export type PhotoStage = 'arrival' | 'listing' | 'packed' | 'shipping' | 'other'
export type Status =
  | 'arrived'
  | 'quarantine'
  | 'ready'
  | 'listed'
  | 'held'
  | 'sold'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'kept'
  | 'died'
  | 'returned'

export interface LocationIn {
  name: string
  kind: LocationKind
  device_id?: string | null
  notes?: string | null
  active: boolean
}
export interface Location extends LocationIn {
  id: string
  fish_count: number
}

export interface ImportCosts {
  freight: number
  permits: number
  vet: number
  boxes: number
  other: number
}
export interface ImportIn {
  supplier: string
  country: string
  arrived_on: string | null
  currency: string
  fx_rate: number
  costs: ImportCosts
  notes?: string | null
}
export interface ImportSummary extends ImportIn {
  id: string
  code: string
  created_at: string
  item_count: number
  fish_count: number
  purchase_usd: number
  landed_usd: number
  on_hand: number
  lost_usd: number
}

export interface ItemIn {
  kind: ItemKind
  variety: string
  breeder?: string | null
  size_cm?: number | null
  sex: Sex
  born_year?: number | null
  import_id?: string | null
  location_id?: string | null
  purchase_cost: number
  quantity_start: number
  price?: number | null
  member_price?: number | null
  notes?: string | null
  tags: string[]
}

export interface Photo {
  id: string
  url: string
  stage: PhotoStage
  caption: string | null
  taken_at: string
}
export interface Cost {
  purchase_usd: number
  share_usd: number
  landed_usd: number
  each_usd: number
  below_cost: boolean
}
export interface Item extends ItemIn {
  id: string
  code: string
  status: Status
  quantity: number
  parent_id: string | null
  photos: Photo[]
  cost: Cost | null
  location_name: string | null
  import_code: string | null
  hold: {
    customer_id: string
    customer_name: string
    deposit_usd: number
    until: string | null
    note: string | null
    since: string
  } | null
  order_id: string | null
  sold: number
  shopify: Record<string, unknown> | null
  created_at: string
  updated_at: string
}
export interface Event {
  at: string
  by: string
  type: string
  text: string
}
export interface ItemDetail extends Item {
  events: Event[]
  children: Item[]
}
export interface Overview {
  fish_on_hand: number
  koi_on_hand: number
  tosai_on_hand: number
  stock_cost_usd: number
  stock_asking_usd: number
  unpriced: number
  below_cost: number
  by_status: Record<string, number>
}
