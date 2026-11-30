import SetMealOutlinedIcon from '@mui/icons-material/SetMealOutlined'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { apiUrl } from '../../lib/api'
import type { Photo, Status } from './types'

export const STATUS_LABEL: Record<Status, string> = {
  arrived: 'Arrived',
  quarantine: 'Quarantine',
  ready: 'Ready',
  listed: 'Listed',
  held: 'On hold',
  sold: 'Sold',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  kept: 'Keeping',
  died: 'Died',
  returned: 'Returned',
}
export const STATUSES = Object.keys(STATUS_LABEL) as Status[]

type ChipColor = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'
const STATUS_COLOR: Record<Status, ChipColor> = {
  arrived: 'info',
  quarantine: 'warning',
  ready: 'primary',
  listed: 'primary',
  held: 'secondary',
  sold: 'success',
  packed: 'success',
  shipped: 'success',
  delivered: 'default',
  kept: 'default',
  died: 'error',
  returned: 'warning',
}

export function StatusChip({ status, size = 'small' }: { status: Status; size?: 'small' | 'medium' }) {
  return <Chip size={size} color={STATUS_COLOR[status]} variant="outlined" label={STATUS_LABEL[status]} />
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const money = (n: number | null | undefined, whole = false) =>
  n === null || n === undefined ? '—' : (whole ? usd0 : usd).format(n)

/** First listing photo, else the newest photo. */
export function coverPhoto(photos: Photo[]): Photo | undefined {
  return photos.find((p) => p.stage === 'listing') ?? photos[photos.length - 1]
}

export function Thumb({ photo, size = 64 }: { photo?: Photo; size?: number }) {
  return (
    <Box
      sx={{
        width: size,
        height: Math.round(size * 1.33),
        flexShrink: 0,
        borderRadius: '10px',
        overflow: 'hidden',
        bgcolor: 'action.hover',
        display: 'grid',
        placeItems: 'center',
        color: 'text.disabled',
      }}
    >
      {photo ? (
        <Box component="img" src={apiUrl(photo.url)} alt="" loading="lazy" sx={{ width: 1, height: 1, objectFit: 'cover' }} />
      ) : (
        <SetMealOutlinedIcon />
      )}
    </Box>
  )
}

/** Turn a number field's text into a number, or null when empty. */
export function num(text: string): number | null {
  if (text.trim() === '') return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

/**
 * Shrink a phone photo before upload: longest side 2000px, JPEG ~0.85. A 12 MP photo
 * goes from ~4 MB to ~400 KB, so uploads are quick on a cell connection.
 */
export async function shrinkPhoto(file: File, maxSide = 2000): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read photo'))), 'image/jpeg', 0.85),
  )
}

const SECTIONS = [
  { to: '/inventory', label: 'Fish' },
  { to: '/inventory/imports', label: 'Imports' },
  { to: '/inventory/ponds', label: 'Ponds & tanks' },
]

/** Tabs across the top of every inventory page. */
export function InventoryTabs() {
  const { pathname } = useLocation()
  const current = SECTIONS.findLast((s) => pathname.startsWith(s.to))?.to ?? '/inventory'
  return (
    <Stack sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Tabs value={current} variant="scrollable" allowScrollButtonsMobile>
        {SECTIONS.map((s) => (
          <Tab key={s.to} value={s.to} label={s.label} component={RouterLink} to={s.to} />
        ))}
      </Tabs>
    </Stack>
  )
}
