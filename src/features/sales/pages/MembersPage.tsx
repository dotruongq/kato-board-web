import MailOutlineIcon from '@mui/icons-material/EmailOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { fetchShopifyStatus, setupShopify } from '../../shopify/ShopifyCard'
import {
  approveMember,
  declineMember,
  fetchMemberRequests,
  importMembers,
  INTEREST_LABEL,
  type MemberRequest,
  type MemberStatus,
} from '../../shopify/members'
import { money } from '../../inventory/shared'
import { SalesTabs, formatPhone, shortDate } from '../shared'

const EMPTY: Record<MemberStatus, string> = {
  pending: 'No one waiting',
  approved: 'No members yet',
  declined: 'Nothing declined',
}

/** A ready-to-send "you're in" email, since Shopify doesn't send one when the tag is added. */
function welcomeMail(r: MemberRequest, shop: string | null): string {
  const first = (r.name ?? '').split(' ')[0] || 'there'
  const site = shop ? `https://${shop}.myshopify.com` : ''
  const body = [
    `Hi ${first},`,
    '',
    'Your KATO membership is approved.',
    `Sign in to see new shipment photos before they go public${site ? `: ${site}/pages/members` : '.'}`,
    '',
    'KATO Koi',
  ].join('\n')
  return `mailto:${r.email}?subject=${encodeURIComponent('Your KATO membership is approved')}&body=${encodeURIComponent(body)}`
}

/** Their page in Shopify admin, which lists every website order (supplies too). */
function shopifyAdmin(r: MemberRequest, shop: string | null): string | null {
  const id = r.shopify_id?.split('/').pop()
  return shop && id ? `https://admin.shopify.com/store/${shop}/customers/${id}` : null
}

function RequestRow({
  r,
  shop,
  onDone,
}: {
  r: MemberRequest
  shop: string | null
  onDone: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const act = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      onDone(message)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const who = r.name || r.email || 'Website sign-up'

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
          {r.customer_id ? (
            <Box component={RouterLink} to={`/sales/customers/${r.customer_id}`} sx={{ color: 'inherit' }}>
              {who}
            </Box>
          ) : (
            who
          )}
        </Typography>
        {r.emails_ok && <Chip size="small" label="OK to email" color="success" variant="outlined" />}
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
        <Box component="a" href={`mailto:${r.email}`} sx={{ color: 'inherit' }}>
          {r.email}
        </Box>
        {r.phone && (
          <>
            {' · '}
            <Box component="a" href={`tel:${r.phone}`} sx={{ color: 'inherit' }}>
              {formatPhone(r.phone)}
            </Box>
          </>
        )}
      </Typography>
      {r.address && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {r.address}
        </Typography>
      )}
      {r.interests.length > 0 && (
        <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', my: 0.75 }}>
          {r.interests.map((i) => (
            <Chip key={i} size="small" label={INTEREST_LABEL[i]} color={i === 'dealer' ? 'warning' : 'primary'} variant="outlined" />
          ))}
        </Stack>
      )}
      <Typography variant="body2" sx={{ mt: 0.25 }}>
        {r.order_count ? (
          <Box component={RouterLink} to={`/sales/customers/${r.customer_id}`} sx={{ color: 'inherit' }}>
            {r.order_count} order{r.order_count === 1 ? '' : 's'} · {money(r.spent_usd, true)}
          </Box>
        ) : (
          <Box component="span" sx={{ color: 'text.secondary' }}>
            No orders in Kato yet
          </Box>
        )}
        {shopifyAdmin(r, shop) && (
          <>
            {' · '}
            <Box component="a" href={shopifyAdmin(r, shop)!} target="_blank" rel="noreferrer" sx={{ color: 'inherit' }}>
              All website orders
            </Box>
          </>
        )}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {r.joined_via === 'form' ? 'Joined' : 'Signed in, no join form yet'} {shortDate(r.at)}
        {r.decided_at && r.status !== 'pending'
          ? ` · ${r.status === 'approved' ? 'approved' : 'declined'} ${shortDate(r.decided_at)}${r.decided_by ? ` by ${r.decided_by}` : ''}`
          : ''}
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" sx={{ gap: 1, mt: 1.25, flexWrap: 'wrap' }}>
        {r.status !== 'approved' && (
          <Button
            variant="contained"
            size="small"
            disabled={busy}
            onClick={() => act(() => approveMember(r.id), `${who} is a member`)}
            sx={{ borderRadius: 999 }}
          >
            Approve
          </Button>
        )}
        {r.status === 'pending' && (
          <Button size="small" color="inherit" disabled={busy} onClick={() => act(() => declineMember(r.id), `Declined ${who}`)}>
            Decline
          </Button>
        )}
        {r.status === 'approved' && r.email && (
          <Button size="small" variant="outlined" startIcon={<MailOutlineIcon />} href={welcomeMail(r, shop)} sx={{ borderRadius: 999 }}>
            Email them
          </Button>
        )}
      </Stack>
    </Paper>
  )
}

export default function MembersPage() {
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') ?? 'pending') as MemberStatus
  const list = usePolling(() => fetchMemberRequests(status), 60_000, status)
  const shopify = usePolling(fetchShopifyStatus, 300_000)
  const [toast, setToast] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const done = (message: string) => {
    setToast(message)
    list.refresh()
  }
  const turnOn = async () => {
    try {
      await setupShopify()
      shopify.refresh()
      setToast('Website sign-ups now come here')
    } catch (e) {
      setToast((e as Error).message)
    }
  }
  const runImport = async () => {
    setImporting(true)
    try {
      const { added } = await importMembers()
      done(added ? `Found ${added} older sign-up${added === 1 ? '' : 's'}` : 'No older sign-ups to add')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setImporting(false)
    }
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 1, fontSize: { xs: 26, sm: 32 } }}>
        Sales
      </Typography>
      <SalesTabs />
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
        People who asked to join on the website. Approve to unlock the members photo page for them.
      </Typography>

      {shopify.data && !shopify.data.webhooks.includes('customers/create') && (
        <Alert
          severity="info"
          sx={{ mb: 1.5 }}
          action={
            <Button color="inherit" size="small" onClick={turnOn}>
              Turn on
            </Button>
          }
        >
          New sign-ups don't reach Kato Board yet.
        </Alert>
      )}
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={status}
          onChange={(_, v) => v && setParams(v === 'pending' ? {} : { status: v }, { replace: true })}
        >
          <ToggleButton value="pending">Waiting</ToggleButton>
          <ToggleButton value="approved">Members</ToggleButton>
          <ToggleButton value="declined">Declined</ToggleButton>
        </ToggleButtonGroup>
        <Box sx={{ flex: 1 }} />
        <Button size="small" onClick={runImport} disabled={importing}>
          Check for older sign-ups
        </Button>
      </Stack>

      {list.error && !list.data && <Alert severity="error">{list.error.message}</Alert>}
      {!list.data && !list.error && <Skeleton variant="rounded" height={90} />}
      {list.data?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>{EMPTY[status]}</Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1 }}>
        {list.data?.map((r) => (
          <RequestRow key={r.id} r={r} shop={shopify.data?.shop ?? null} onDone={done} />
        ))}
      </Stack>
      <Snackbar open={toast !== null} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
    </Box>
  )
}
