import { apiGet, apiSend } from '../../lib/api'

// Website sign-ups waiting to become members (kato-board-api src/features/shopify/members.py).

export type MemberStatus = 'pending' | 'approved' | 'declined'

export interface MemberRequest {
  id: string // Shopify customer gid
  name: string | null
  email: string | null
  phone: string | null
  // Ticked "email me" at sign-up: OK to send them shipment emails.
  emails_ok: boolean
  customer_id: string | null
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
