import { apiGet, apiSend } from '../../lib/api'

// Website members: everyone who signed in on the website (kato-board-api src/features/shopify/members.py).

export type Interest = 'merch_deals' | 'fish_deals' | 'presale' | 'dealer'

export const INTEREST_LABEL: Record<Interest, string> = {
  fish_deals: 'Fish deals',
  merch_deals: 'Supply deals',
  presale: 'Pre-sale',
  dealer: 'Dealer / bulk',
}

export interface Member {
  id: string // Shopify customer gid
  name: string | null
  email: string | null
  phone: string | null
  interests: Interest[]
  // Asked for deals or pre-sale emails (or ticked "email me" on Shopify).
  emails_ok: boolean
  // Finished the welcome step (picked interests); false = only signed in so far.
  onboarded: boolean
  customer_id: string | null
  saved_count: number
  order_count: number
  spent_usd: number
  at: string
}

export const fetchMembers = () => apiGet<Member[]>('/api/shopify/members')
export const importMembers = () => apiSend<{ added: number }>('POST', '/api/shopify/members/import')

// ---- Wishlists: fish members saved (src/features/shopify/wishlist.py) ----

export interface WaitingPerson {
  email: string | null
  phone: string | null
  name: string | null
  customer_id: string | null
  at: string
}

export interface WaitingFish {
  product_id: string
  handle: string
  title: string
  latest_at: string
  count: number
  // Can it be bought on the website right now? null when Shopify couldn't say.
  in_stock: boolean | null
  people: WaitingPerson[]
}

export const fetchWaiting = () => apiGet<WaitingFish[]>('/api/shopify/wishlists')
export const markTold = (productId: string) =>
  apiSend<{ cleared: number }>('POST', `/api/shopify/wishlists/${encodeURIComponent(productId)}/told`)
