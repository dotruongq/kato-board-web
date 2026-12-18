import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import MailOutlineIcon from '@mui/icons-material/EmailOutlined'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { fetchShopifyStatus } from '../../shopify/ShopifyCard'
import { fetchWaiting, markTold, type WaitingFish } from '../../shopify/members'
import { SalesTabs, formatPhone, shortDate } from '../shared'

const storeUrl = (shop: string | null, handle: string) => (shop ? `https://${shop}.myshopify.com/products/${handle}` : null)

/** Opens the mail app with everyone in Bcc, so they don't see each other's addresses. */
function backInStockMail(f: WaitingFish, shop: string | null): string {
  const link = storeUrl(shop, f.handle)
  const body = [
    'Hi,',
    '',
    `Good news: ${f.title} is available again${link ? `: ${link}` : '.'}`,
    "It's on your wishlist, so you're hearing first. Fish like this go quickly, so don't wait too long.",
    '',
    'KATO Koi',
  ].join('\n')
  const bcc = f.people.map((p) => p.email).filter(Boolean).join(',')
  return `mailto:?bcc=${encodeURIComponent(bcc)}&subject=${encodeURIComponent(`${f.title} is back at KATO`)}&body=${encodeURIComponent(body)}`
}

function FishRow({ f, shop, onDone }: { f: WaitingFish; shop: string | null; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const link = storeUrl(shop, f.handle)

  const told = async () => {
    setBusy(true)
    setError(null)
    try {
      const { cleared } = await markTold(f.product_id)
      onDone(`Cleared ${cleared} from ${f.title}`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const copy = async () => {
    await navigator.clipboard.writeText(f.people.map((p) => p.email).filter(Boolean).join(', '))
    onDone('Emails copied')
  }

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
          {link ? (
            <Box component="a" href={link} target="_blank" rel="noreferrer" sx={{ color: 'inherit' }}>
              {f.title}
            </Box>
          ) : (
            f.title
          )}
        </Typography>
        {f.in_stock === true && <Chip size="small" label="Back in stock" color="success" />}
        {f.in_stock === false && <Chip size="small" label="Still out" variant="outlined" />}
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.75 }}>
        {f.count} saved · latest {shortDate(f.latest_at)}
      </Typography>
      <Stack sx={{ gap: 0.25 }}>
        {f.people.map((p) => (
          <Typography key={`${p.email ?? p.customer_id}-${p.at}`} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
            {p.customer_id ? (
              <Box component={RouterLink} to={`/sales/customers/${p.customer_id}`} sx={{ color: 'inherit' }}>
                {p.name || p.email}
              </Box>
            ) : (
              p.name || p.email
            )}
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {p.name ? ` · ${p.email}` : ''}
              {p.phone ? ` · ${formatPhone(p.phone)}` : ''}
            </Box>
          </Typography>
        ))}
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" sx={{ gap: 1, mt: 1.25, flexWrap: 'wrap' }}>
        <Button variant="contained" size="small" startIcon={<MailOutlineIcon />} href={backInStockMail(f, shop)} sx={{ borderRadius: 999 }}>
          Email them all
        </Button>
        <Button size="small" startIcon={<ContentCopyIcon />} onClick={copy}>
          Copy emails
        </Button>
        <Button size="small" color="inherit" disabled={busy} onClick={told}>
          Told them
        </Button>
        {link && (
          <Button size="small" endIcon={<OpenInNewIcon />} href={link} target="_blank" rel="noreferrer">
            Page
          </Button>
        )}
      </Stack>
    </Paper>
  )
}

export default function WishlistsPage() {
  const list = usePolling(fetchWaiting, 120_000)
  const shopify = usePolling(fetchShopifyStatus, 300_000)
  const [toast, setToast] = useState<string | null>(null)
  const shop = shopify.data?.shop ?? null
  const back = list.data?.filter((f) => f.in_stock) ?? []
  const out = list.data?.filter((f) => !f.in_stock) ?? []

  const done = (message: string) => {
    setToast(message)
    list.refresh()
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 1, fontSize: { xs: 26, sm: 32 } }}>
        Sales
      </Typography>
      <SalesTabs />
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
        Fish members saved with the heart. When a sold-out one is back, email them, then tap Told them.
      </Typography>
      {shopify.data && !shopify.data.webhooks.includes('inventory_levels/update') && (
        <Alert severity="info" sx={{ mb: 1.5 }}>
          Back-in-stock alerts are off until you tap Turn on under Members.
        </Alert>
      )}

      {list.error && !list.data && <Alert severity="error">{list.error.message}</Alert>}
      {!list.data && !list.error && <Skeleton variant="rounded" height={90} />}
      {list.data?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>No saved fish yet</Typography>
        </Paper>
      )}
      {back.length > 0 && (
        <Typography variant="overline" sx={{ display: 'block', color: 'success.main', fontWeight: 700 }}>
          Back in stock: tell them
        </Typography>
      )}
      <Stack sx={{ gap: 1, mb: 2 }}>
        {back.map((f) => (
          <FishRow key={f.product_id} f={f} shop={shop} onDone={done} />
        ))}
      </Stack>
      {back.length > 0 && out.length > 0 && (
        <Typography variant="overline" sx={{ display: 'block', color: 'text.secondary', fontWeight: 700 }}>
          Still out
        </Typography>
      )}
      <Stack sx={{ gap: 1 }}>
        {out.map((f) => (
          <FishRow key={f.product_id} f={f} shop={shop} onDone={done} />
        ))}
      </Stack>
      <Snackbar open={toast !== null} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
    </Box>
  )
}
