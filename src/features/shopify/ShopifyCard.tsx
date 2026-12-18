import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { apiGet, apiSend } from '../../lib/api'
import type { ItemDetail } from '../inventory/types'

export interface ShopifyStatus {
  configured: boolean
  shop: string | null
  location: string | null
  webhooks: string[]
  linked: number
  // Website sign-ups waiting for approval.
  members_pending: number
  // People waiting on a sold-out fish (Notify me).
  notify_waiting: number
  failing: number
  conflicts: { _id: string; shopify_name: string; reason: string; items: string[]; total_usd: number; at: string }[]
}
interface Product {
  id: string
  title: string
  handle: string
  variants: { id: string; title: string; price: string }[]
}

export const fetchShopifyStatus = () => apiGet<ShopifyStatus>('/api/shopify/status')
export const resolveConflict = (id: string) => apiSend('POST', `/api/shopify/conflicts/${encodeURIComponent(id)}/resolve`)
// Subscribes Shopify's order and sign-up webhooks; safe to run again.
export const setupShopify = () => apiSend<ShopifyStatus>('POST', '/api/shopify/setup')

const GONE = ['sold', 'packed', 'shipped', 'delivered', 'died']

function defaultTitle(item: ItemDetail) {
  return [item.breeder, item.variety, item.size_cm ? `${item.size_cm}cm` : null].filter(Boolean).join(' ')
}

/** On a fish's page: its website listing, created and kept in step by Kato. */
export function ShopifyCard({ item, onChanged, notify }: { item: ItemDetail; onChanged: () => void; notify: (m: string) => void }) {
  const [status, setStatus] = useState<ShopifyStatus | null>(null)
  const [publishing, setPublishing] = useState<{ title: string; description: string } | null>(null)
  const [linking, setLinking] = useState(false)
  const [busy, setBusy] = useState(false)
  const link = item.shopify as null | {
    url?: string | null
    title?: string
    managed?: boolean
    qty?: number | null
    synced_at?: string
    error?: string | null
    handle?: string
  }

  useEffect(() => {
    fetchShopifyStatus().then(setStatus).catch(() => {})
  }, [])

  const act = async (p: Promise<unknown>, msg: string) => {
    setBusy(true)
    try {
      await p
      notify(msg)
      onChanged()
      return true
    } catch (e) {
      notify((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }

  const gone = GONE.includes(item.status)
  const online = link && link.qty != null ? (link.qty > 0 ? (item.kind === 'tosai' ? `${link.qty} for sale online` : 'For sale online') : 'Sold out online') : null

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1.25 }}>
        <StorefrontOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
        <Typography variant="h6" sx={{ flex: 1, fontSize: 17 }}>
          Website
        </Typography>
        {online && <Chip size="small" variant="outlined" color={link!.qty! > 0 ? 'success' : 'default'} label={online} />}
      </Stack>

      {status && !status.configured && !link ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Shopify isn't connected yet. Once it is, you can put this fish on the website from here, and Kato keeps its stock and price in step.
        </Typography>
      ) : link ? (
        <>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {link.title}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
            {link.managed ? 'Listing made by Kato' : 'Linked to an existing Shopify listing'}
            {link.synced_at ? ` · synced ${new Date(link.synced_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''}
          </Typography>
          {link.error && (
            <Alert
              severity="warning"
              sx={{ mt: 1 }}
              action={
                <Button size="small" disabled={busy} onClick={() => act(apiSend('POST', `/api/shopify/items/${item.code}/push`), 'Shopify is up to date')}>
                  Retry
                </Button>
              }
            >
              Shopify didn't take the last change: {link.error}
            </Alert>
          )}
          <Stack direction="row" sx={{ gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
            {link.url && (
              <Button size="small" variant="outlined" endIcon={<OpenInNewIcon fontSize="small" />} href={link.url} target="_blank" sx={{ borderRadius: 999 }}>
                View
              </Button>
            )}
            {link.managed && !gone && (
              <Button size="small" variant="outlined" onClick={() => setPublishing({ title: link.title ?? defaultTitle(item), description: '' })} sx={{ borderRadius: 999 }}>
                Update listing
              </Button>
            )}
            <Button size="small" color="inherit" disabled={busy} onClick={() => act(apiSend('DELETE', `/api/shopify/items/${item.code}/link`), 'Unlinked')}>
              Unlink
            </Button>
          </Stack>
        </>
      ) : gone ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Not on the website.
        </Typography>
      ) : (
        <>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            Not on the website yet. Kato creates the listing with the listing photos, then keeps it sold out whenever this fish is held or sold anywhere.
          </Typography>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              disabled={item.price == null}
              onClick={() => setPublishing({ title: defaultTitle(item), description: '' })}
              sx={{ borderRadius: 999 }}
            >
              Put on website
            </Button>
            <Button variant="outlined" onClick={() => setLinking(true)} sx={{ borderRadius: 999 }}>
              Link existing listing
            </Button>
          </Stack>
          {item.price == null && (
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
              Set a price first.
            </Typography>
          )}
        </>
      )}

      <Dialog open={publishing !== null} onClose={() => setPublishing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{link ? 'Update website listing' : 'Put on website'}</DialogTitle>
        <DialogContent>
          {publishing && (
            <Stack sx={{ gap: 2, pt: 1 }}>
              <TextField size="small" label="Title" value={publishing.title} onChange={(e) => setPublishing({ ...publishing, title: e.target.value })} />
              <TextField
                size="small"
                label="Description (optional)"
                multiline
                minRows={3}
                value={publishing.description}
                placeholder="Empty = variety, breeder, size, sex and born year"
                onChange={(e) => setPublishing({ ...publishing, description: e.target.value })}
              />
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Uses the photos marked “Listing” ({item.photos.filter((p) => p.stage === 'listing').length}). Price {item.price != null ? `$${item.price}` : '—'}.
                {!link && ' The fish becomes Listed.'}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPublishing(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={busy}
            startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}
            onClick={async () => {
              if (!publishing) return
              const ok = await act(
                apiSend('POST', `/api/shopify/items/${item.code}/publish`, {
                  title: publishing.title.trim() || null,
                  description: publishing.description.trim() ? `<p>${publishing.description.trim().replace(/\n+/g, '</p><p>')}</p>` : null,
                }),
                link ? 'Listing updated' : 'On the website',
              )
              if (ok) setPublishing(null)
            }}
          >
            {link ? 'Update' : 'Publish'}
          </Button>
        </DialogActions>
      </Dialog>

      {linking && <LinkDialog code={item.code} onClose={() => setLinking(false)} onLinked={() => (setLinking(false), notify('Linked'), onChanged())} />}
    </Paper>
  )
}

function LinkDialog({ code, onClose, onLinked }: { code: string; onClose: () => void; onLinked: () => void }) {
  const [handle, setHandle] = useState('')
  const [product, setProduct] = useState<Product | null>(null)
  const [variant, setVariant] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Accept a pasted product link as well as a bare handle.
  const clean = (h: string) => h.trim().replace(/^.*\/products\//, '').replace(/[?#].*$/, '')

  const find = async () => {
    setError(null)
    try {
      const p = await apiGet<Product>(`/api/shopify/products/${encodeURIComponent(clean(handle))}`)
      setProduct(p)
      setVariant(p.variants.length === 1 ? p.variants[0].id : '')
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const save = async () => {
    if (!product) return
    try {
      await apiSend('POST', `/api/shopify/items/${code}/link`, { handle: product.handle, variant_id: variant || null })
      onLinked()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Link to an existing listing</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <Stack direction="row" sx={{ gap: 1 }}>
            <TextField size="small" fullWidth label="Product link or handle" value={handle} onChange={(e) => setHandle(e.target.value)} />
            <Button variant="outlined" onClick={find} disabled={!handle.trim()}>
              Find
            </Button>
          </Stack>
          {product && (
            <Box>
              <Typography sx={{ fontWeight: 600 }}>{product.title}</Typography>
              {product.variants.length > 1 && (
                <TextField select size="small" fullWidth label="Which one is this fish?" value={variant} onChange={(e) => setVariant(e.target.value)} sx={{ mt: 1.5 }}>
                  {product.variants.map((v) => (
                    <MenuItem key={v.id} value={v.id}>
                      {v.title} · ${v.price}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            </Box>
          )}
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            For listings made in Shopify (like a bowl with several koi). Kato then controls that one's stock and price; the rest of the listing stays as you made it.
          </Typography>
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!product || (product.variants.length > 1 && !variant)} onClick={save}>
          Link
        </Button>
      </DialogActions>
    </Dialog>
  )
}
