import { apiGet, apiSend, apiUpload } from '../../lib/api'
import type {
  ImportIn,
  ImportSummary,
  Item,
  ItemDetail,
  ItemIn,
  Location,
  LocationIn,
  Overview,
  Photo,
  PhotoStage,
  Status,
} from './types'

const B = '/api/inventory'

export const fetchOverview = () => apiGet<Overview>(`${B}/overview`)
export const fetchItems = (params: Record<string, string>) => apiGet<Item[]>(`${B}/items`, params)
export const fetchItem = (code: string) => apiGet<ItemDetail>(`${B}/items/${encodeURIComponent(code)}`)
export const createItem = (item: ItemIn) => apiSend<ItemDetail>('POST', `${B}/items`, item)
export const updateItem = (code: string, patch: Partial<ItemIn>) =>
  apiSend<ItemDetail>('PATCH', `${B}/items/${code}`, patch)
export const changeStatus = (code: string, status: Status, note?: string) =>
  apiSend<ItemDetail>('POST', `${B}/items/${code}/status`, { status, note })
export const lotChange = (code: string, count: number, reason: 'died' | 'culled' | 'count_fix', note?: string) =>
  apiSend<ItemDetail>('POST', `${B}/items/${code}/lot-change`, { count, reason, note })
export const pickFromLot = (code: string, body: { size_cm?: number | null; price?: number | null; note?: string }) =>
  apiSend<ItemDetail>('POST', `${B}/items/${code}/pick`, body)
export const uploadPhoto = (code: string, file: Blob, stage: PhotoStage) =>
  apiUpload<Photo>(`${B}/items/${code}/photos`, file, { stage })
export const deletePhoto = (code: string, photoId: string) =>
  apiSend('DELETE', `${B}/items/${code}/photos/${photoId}`)

export const fetchLocations = () => apiGet<Location[]>(`${B}/locations`)
export const createLocation = (loc: LocationIn) => apiSend<Location>('POST', `${B}/locations`, loc)
export const updateLocation = (id: string, loc: LocationIn) => apiSend('PUT', `${B}/locations/${id}`, loc)

export const fetchImports = () => apiGet<ImportSummary[]>(`${B}/imports`)
export const createImport = (imp: ImportIn) => apiSend<ImportSummary>('POST', `${B}/imports`, imp)
export const updateImport = (id: string, imp: ImportIn) => apiSend<ImportSummary>('PUT', `${B}/imports/${id}`, imp)
