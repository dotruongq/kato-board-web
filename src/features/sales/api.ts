import { apiGet, apiSend } from '../../lib/api'
import type {
  Customer,
  CustomerDetail,
  CustomerIn,
  HoldIn,
  Inquiry,
  InquiryStatus,
  Order,
  OrderCosts,
  OrderIn,
  OrderStatus,
  PaymentIn,
  Summary,
  Channel,
} from './types'

const B = '/api/sales'

export const fetchSummary = () => apiGet<Summary>(`${B}/summary`)

export const fetchCustomers = (q?: string) => apiGet<Customer[]>(`${B}/customers`, q ? { q } : undefined)
export const fetchCustomer = (code: string) => apiGet<CustomerDetail>(`${B}/customers/${code}`)
export const createCustomer = (c: CustomerIn) => apiSend<Customer>('POST', `${B}/customers`, c)
export const updateCustomer = (code: string, c: CustomerIn) => apiSend<CustomerDetail>('PUT', `${B}/customers/${code}`, c)
export const addCustomerPayment = (code: string, p: PaymentIn) => apiSend('POST', `${B}/customers/${code}/payments`, p)

export const fetchInquiries = (params: Record<string, string>) => apiGet<Inquiry[]>(`${B}/inquiries`, params)
export const createInquiry = (body: {
  item_id: string
  customer_id: string
  channel: Channel
  message?: string | null
  offer_usd?: number | null
}) => apiSend<Inquiry[]>('POST', `${B}/inquiries`, body)
export const updateInquiry = (id: string, body: { status?: InquiryStatus; offer_usd?: number | null }) =>
  apiSend('PATCH', `${B}/inquiries/${id}`, body)

export const placeHold = (itemCode: string, h: HoldIn) => apiSend('POST', `${B}/items/${itemCode}/hold`, h)
export const releaseHold = (itemCode: string) => apiSend('DELETE', `${B}/items/${itemCode}/hold`)

export const fetchOrders = (params: Record<string, string>) => apiGet<Order[]>(`${B}/orders`, params)
export const fetchOrder = (code: string) => apiGet<Order>(`${B}/orders/${code}`)
export const createOrder = (o: OrderIn) => apiSend<Order>('POST', `${B}/orders`, o)
export const updateOrder = (code: string, patch: Partial<OrderIn> & { costs?: OrderCosts }) =>
  apiSend<Order>('PATCH', `${B}/orders/${code}`, patch)
export const changeOrderStatus = (code: string, status: OrderStatus) =>
  apiSend<Order>('POST', `${B}/orders/${code}/status`, { status })
export const addOrderPayment = (code: string, p: PaymentIn) => apiSend<Order>('POST', `${B}/orders/${code}/payments`, p)
