import AddIcon from '@mui/icons-material/Add'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { money } from '../../inventory/shared'
import { fetchOrders, fetchSummary } from '../api'
import { fetchShopifyStatus, resolveConflict } from '../../shopify/ShopifyCard'
import { CHANNEL_LABEL, OrderChip, SalesTabs, shortDate } from '../shared'
import type { Order } from '../types'

function Stat({ label, value, to, tone }: { label: string; value: string; to?: string; tone?: string }) {
  return (
    <Paper
      variant="outlined"
      component={to ? RouterLink : 'div'}
      {...(to ? { to } : {})}
      sx={{ p: { xs: 1.25, sm: 1.5 }, minWidth: 0, borderRadius: '14px', color: 'inherit', textDecoration: 'none' }}
    >
      <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap component="div">
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 650, fontSize: { xs: 17, sm: 20 }, color: tone }} noWrap>
        {value}
      </Typography>
    </Paper>
  )
}

export function OrderRow({ order }: { order: Order }) {
  const fish = order.lines.map((l) => (l.quantity > 1 ? `${l.quantity}× ${l.variety}` : l.variety)).join(', ')
  return (
    <Paper
      variant="outlined"
      component={RouterLink}
      to={`/sales/orders/${order.code}`}
      sx={{ p: 1.5, color: 'inherit', textDecoration: 'none', display: 'block', '&:hover': { borderColor: 'primary.main' } }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
          {order.customer_name}
        </Typography>
        <Typography sx={{ fontWeight: 650 }}>{money(order.total_usd, true)}</Typography>
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
        {fish}
      </Typography>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mt: 0.75, flexWrap: 'wrap' }}>
        <OrderChip status={order.status} />
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {order.code} · {order.shopify_name ? `Website ${order.shopify_name}` : CHANNEL_LABEL[order.channel]} · {shortDate(order.created_at)}
        </Typography>
        {order.balance_usd > 0.004 && order.status !== 'cancelled' && (
          <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 600 }}>
            owes {money(order.balance_usd, true)}
          </Typography>
        )}
      </Stack>
    </Paper>
  )
}

export default function SalesPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') ?? 'active'
  const summary = usePolling(fetchSummary, 60_000)
  const orders = usePolling(() => fetchOrders(view === 'active' ? { active: 'true' } : {}), 60_000, view)
  const s = summary.data
  const shopify = usePolling(fetchShopifyStatus, 60_000)

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography variant="h4" sx={{ flex: 1, fontSize: { xs: 26, sm: 32 } }}>
          Sales
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} component={RouterLink} to="/sales/orders/new" sx={{ borderRadius: 999 }}>
          New sale
        </Button>
      </Stack>
      <SalesTabs />
      {shopify.data?.conflicts.map((c) => (
        <Alert
          key={c._id}
          severity="error"
          sx={{ mb: 1.5 }}
          action={
            <Button color="inherit" size="small" onClick={() => resolveConflict(c._id).then(shopify.refresh)}>
              Done
            </Button>
          }
        >
          Website order {c.shopify_name} ({money(c.total_usd, true)}) couldn't be taken: {c.reason}. Refund or swap it in Shopify, then tap Done.
        </Alert>
      ))}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(6, 1fr)' }, gap: 1, mb: 2 }}>
        {s ? (
          <>
            <Stat label="Open orders" value={`${s.open_orders}`} />
            <Stat label="To pack" value={`${s.to_pack}`} tone={s.to_pack ? 'primary.main' : undefined} />
            <Stat label="To ship" value={`${s.to_ship}`} tone={s.to_ship ? 'primary.main' : undefined} />
            <Stat label="Owed to you" value={money(s.owed_usd, true)} tone={s.owed_usd ? 'warning.main' : undefined} />
            <Stat label="Open inquiries" value={`${s.open_inquiries}`} to="/sales/inquiries" />
            <Stat label="On hold" value={`${s.holds}`} to="/inventory?status=held" />
          </>
        ) : (
          <Skeleton variant="rounded" height={64} sx={{ gridColumn: '1 / -1' }} />
        )}
      </Box>

      <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setParams(v === 'active' ? {} : { view: v }, { replace: true })} sx={{ mb: 2 }}>
        <ToggleButton value="active">In progress</ToggleButton>
        <ToggleButton value="all">All orders</ToggleButton>
      </ToggleButtonGroup>

      {orders.error && !orders.data && <Alert severity="error">{orders.error.message}</Alert>}
      {!orders.data && !orders.error && <Skeleton variant="rounded" height={90} />}
      {orders.data?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>{view === 'active' ? 'Nothing in progress' : 'No orders yet'}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Sell from a koi's page, or tap New sale.
          </Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1 }}>{orders.data?.map((o) => <OrderRow key={o.id} order={o} />)}</Stack>
    </Box>
  )
}
