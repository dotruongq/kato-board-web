import { apiGet, apiSend } from '../../lib/api'

// Website sign-ups waiting to become members (kato-board-api src/features/shopify/members.py).

export type MemberStatus = 'pending' | 'approved' | 'declined'

export type Interest = 'merch_deals' | 'fish_deals' | 'presale' | 'dealer'

export const INTEREST_LABEL: Record<Interest, string> = {
  merch_deals: 'Supply deals',
  fish_deals: 'Fish deals',
  presale: 'Pre-sale alerts',
  dealer: 'Dealer / bulk',
}

export interface MemberRequest {
  id: string // their email
  name: string | null
  email: string
  phone: string | null
  address: string | null
  interests: Interest[]
  // Asked for deals or pre-sale emails (or ticked "email me" on Shopify).
  emails_ok: boolean
  // "form": filled in the website's join form; "sign-in": only signed in on the website.
  joined_via: 'form' | 'sign-in'
  customer_id: string | null
  shopify_id: string | null
  order_count: number
  spent_usd: number
  status: MemberStatus
  at: string
  decided_at: string | null
  decided_by: string | null
}

const B = '/api/shopify/members'

export const fetchMemberRequests = (status: MemberStatus) => apiGet<MemberRequest[]>(B, { status })
export const approveMember = (id: string) => apiSend<MemberRequest>('POST', `${B}/${encodeURIComponent(id)}/approve`)
export const declineMember = (id: string) => apiSend<MemberRequest>('POST', `${B}/${encodeURIComponent(id)}/decline`)
export const importMembers = () => apiSend<{ added: number }>('POST', `${B}/import`)

// ---- Notify me: people waiting for a sold-out fish (kato-board-api src/features/shopify/notify.py) ----

export interface WaitingPerson {
  email: string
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

export const fetchWaiting = () => apiGet<WaitingFish[]>('/api/shopify/notify')
export const markTold = (productId: string) =>
  apiSend<{ cleared: number }>('POST', `/api/shopify/notify/${encodeURIComponent(productId)}/told`)
