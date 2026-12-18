import MailOutlineIcon from '@mui/icons-material/EmailOutlined'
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
import { money } from '../../inventory/shared'
import { fetchShopifyStatus, setupShopify } from '../../shopify/ShopifyCard'
import { INTEREST_LABEL, fetchMembers, importMembers, type Interest, type Member } from '../../shopify/members'
import { SalesTabs, formatPhone, shortDate } from '../shared'

const INTERESTS = Object.keys(INTEREST_LABEL) as Interest[]

/** Their page in Shopify admin, which lists every website order (supplies too). */
function shopifyAdmin(m: Member, shop: string | null): string | null {
  const id = m.id.split('/').pop()
  return shop && id ? `https://admin.shopify.com/store/${shop}/customers/${id}` : null
}

function MemberRow({ m, shop }: { m: Member; shop: string | null }) {
  const who = m.name || m.email || 'Website member'
  const admin = shopifyAdmin(m, shop)
  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
          {m.customer_id ? (
            <Box component={RouterLink} to={`/sales/customers/${m.customer_id}`} sx={{ color: 'inherit' }}>
              {who}
            </Box>
          ) : (
            who
          )}
        </Typography>
        {m.emails_ok && <Chip size="small" label="OK to email" color="success" variant="outlined" />}
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
        {m.email && (
          <Box component="a" href={`mailto:${m.email}`} sx={{ color: 'inherit' }}>
            {m.email}
          </Box>
        )}
        {m.phone && (
          <>
            {' · '}
            <Box component="a" href={`tel:${m.phone}`} sx={{ color: 'inherit' }}>
              {formatPhone(m.phone)}
            </Box>
          </>
        )}
      </Typography>
      {m.interests.length > 0 && (
        <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', my: 0.75 }}>
          {m.interests.map((i) => (
            <Chip key={i} size="small" label={INTEREST_LABEL[i]} color={i === 'dealer' ? 'warning' : 'primary'} variant="outlined" />
          ))}
        </Stack>
      )}
      <Typography variant="body2" sx={{ mt: 0.25 }}>
        {m.order_count ? (
          <Box component={RouterLink} to={`/sales/customers/${m.customer_id}`} sx={{ color: 'inherit' }}>
            {m.order_count} order{m.order_count === 1 ? '' : 's'} · {money(m.spent_usd, true)}
          </Box>
        ) : (
          <Box component="span" sx={{ color: 'text.secondary' }}>
            No orders in Kato yet
          </Box>
        )}
        {m.saved_count > 0 && (
          <Box component={RouterLink} to="/sales/wishlists" sx={{ color: 'inherit' }}>
            {' · '}
            {m.saved_count} saved
          </Box>
        )}
        {admin && (
          <>
            {' · '}
            <Box component="a" href={admin} target="_blank" rel="noreferrer" sx={{ color: 'inherit' }}>
              Website orders
            </Box>
          </>
        )}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {m.onboarded ? 'Joined' : 'Signed in, hasn’t picked interests yet ·'} {shortDate(m.at)}
      </Typography>
    </Paper>
  )
}

export default function MembersPage() {
  const list = usePolling(fetchMembers, 60_000)
  const shopify = usePolling(fetchShopifyStatus, 300_000)
  const [filter, setFilter] = useState<Interest | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const shop = shopify.data?.shop ?? null

  const shown = (list.data ?? []).filter((m) => !filter || m.interests.includes(filter))
  // Only people who said yes to emails, in Bcc so they don't see each other.
  const emailable = shown.filter((m) => m.emails_ok && m.email)

  const run = async (fn: () => Promise<string>) => {
    setBusy(true)
    try {
      setToast(await fn())
      list.refresh()
      shopify.refresh()
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 1, fontSize: { xs: 26, sm: 32 } }}>
        Sales
      </Typography>
      <SalesTabs />
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
        Everyone who signed in on the website, and what they asked to hear about.
      </Typography>
      {shopify.data && !shopify.data.webhooks.includes('customers/create') && (
        <Alert
          severity="info"
          sx={{ mb: 1.5 }}
          action={
            <Button color="inherit" size="small" disabled={busy} onClick={() => run(() => setupShopify().then(() => 'Sign-ins and stock now come here'))}>
              Turn on
            </Button>
          }
        >
          New sign-ins and back-in-stock alerts don't reach Kato Board yet.
        </Alert>
      )}

      <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap', mb: 1.5, alignItems: 'center' }}>
        <Chip label={`All${list.data ? ` (${list.data.length})` : ''}`} color={filter ? 'default' : 'primary'} onClick={() => setFilter(null)} />
        {INTERESTS.map((i) => (
          <Chip
            key={i}
            label={`${INTEREST_LABEL[i]}${list.data ? ` (${list.data.filter((m) => m.interests.includes(i)).length})` : ''}`}
            color={filter === i ? 'primary' : 'default'}
            variant={filter === i ? 'filled' : 'outlined'}
            onClick={() => setFilter(filter === i ? null : i)}
          />
        ))}
      </Stack>
      <Stack direction="row" sx={{ gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          size="small"
          startIcon={<MailOutlineIcon />}
          disabled={emailable.length === 0}
          href={`mailto:?bcc=${encodeURIComponent(emailable.map((m) => m.email).join(','))}`}
          sx={{ borderRadius: 999 }}
        >
          Email these {emailable.length || ''}
        </Button>
        <Button size="small" disabled={busy} onClick={() => run(() => importMembers().then(({ added }) => (added ? `Found ${added} older account${added === 1 ? '' : 's'}` : 'No older accounts to add')))}>
          Check for older sign-ins
        </Button>
      </Stack>

      {list.error && !list.data && <Alert severity="error">{list.error.message}</Alert>}
      {!list.data && !list.error && <Skeleton variant="rounded" height={90} />}
      {list.data && shown.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>{filter ? 'No one picked this yet' : 'No members yet'}</Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1 }}>
        {shown.map((m) => (
          <MemberRow key={m.id} m={m} shop={shop} />
        ))}
      </Stack>
      <Snackbar open={toast !== null} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
    </Box>
  )
}
