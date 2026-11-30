import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Thumb, money, num } from '../../inventory/shared'
import { addOrderPayment, changeOrderStatus, fetchOrder, updateOrder } from '../api'
import { formatPhone, CHANNEL_LABEL, METHOD_LABEL, ORDER_LABEL, OrderChip, SelectField, shortDate } from '../shared'
import type { Order, OrderCosts, OrderStatus, PayKind, PayMethod } from '../types'

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  paid: { status: 'packed', label: 'Mark packed' },
  packed: { status: 'shipped', label: 'Mark shipped' },
  shipped: { status: 'delivered', label: 'Mark delivered' },
}
const dollar = { input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1.25, minHeight: 32 }}>
        <Typography variant="h6" sx={{ flex: 1, fontSize: 17 }}>
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Paper>
  )
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <Stack direction="row" sx={{ py: 0.4, gap: 2 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary', flex: 1 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: strong ? 650 : 500, color: tone }}>
        {value}
      </Typography>
    </Stack>
  )
}

export default function OrderPage() {
  const { code = '' } = useParams()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const [costs, setCosts] = useState<Record<keyof OrderCosts, string> | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const load = useCallback(() => {
    fetchOrder(code).then(setOrder).catch((e: Error) => setError(e.message))
  }, [code])
  useEffect(load, [load])

  const run = async (p: Promise<Order>, msg?: string) => {
    try {
      setOrder(await p)
      if (msg) setToast(msg)
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  if (error && !order) return <Alert severity="error">{error}</Alert>
  if (!order) return <Skeleton variant="rounded" height={420} />

  const next = NEXT[order.status]
  const cancelled = order.status === 'cancelled'
  const extra = order.costs.shipping_label + order.costs.box + order.costs.fees + order.costs.other
  const a = order.ship_to

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
        <IconButton component={RouterLink} to="/sales" aria-label="Back to sales">
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h4" sx={{ fontSize: { xs: 24, sm: 30 } }} noWrap>
            {order.customer_name}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            <Box component="span" sx={{ fontFamily: 'monospace' }}>
              {order.code}
            </Box>{' '}
            · {CHANNEL_LABEL[order.channel]} · {shortDate(order.created_at)}
          </Typography>
        </Box>
      </Stack>

      <Stack sx={{ gap: 2 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
            <OrderChip status={order.status} />
            <Box sx={{ flex: 1 }} />
            {order.balance_usd > 0.004 && !cancelled && (
              <Button variant="contained" onClick={() => setPaying(true)} sx={{ borderRadius: 999 }}>
                Record payment
              </Button>
            )}
            {next && (
              <Button variant={order.balance_usd > 0.004 ? 'outlined' : 'contained'} onClick={() => run(changeOrderStatus(order.code, next.status), ORDER_LABEL[next.status])} sx={{ borderRadius: 999 }}>
                {next.label}
              </Button>
            )}
            {order.status === 'open' && (
              <Button onClick={() => run(changeOrderStatus(order.code, 'paid'), 'Marked paid')} sx={{ borderRadius: 999 }}>
                Mark paid
              </Button>
            )}
          </Stack>
          {order.customer_phone && (
            <Typography variant="body2" sx={{ mt: 1.5 }}>
              <Box component={RouterLink} to={`/sales/customers/${order.customer_id}`} sx={{ color: 'primary.main' }}>
                {order.customer_name}
              </Box>{' '}
              · <a href={`tel:${order.customer_phone}`} style={{ color: 'inherit' }}>{formatPhone(order.customer_phone)}</a>
            </Typography>
          )}
        </Paper>

        <Card title="Fish">
          <Stack sx={{ gap: 1.25 }}>
            {order.lines.map((l) => (
              <Stack key={l.item_id} component={RouterLink} to={`/inventory/items/${l.item_id}`} direction="row" sx={{ gap: 1.25, alignItems: 'center', color: 'inherit', textDecoration: 'none' }}>
                <Thumb photo={l.photo_url ? { id: '', url: l.photo_url, stage: 'listing', caption: null, taken_at: '' } : undefined} size={44} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {l.quantity > 1 ? `${l.quantity} × ` : ''}
                    {l.variety}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {l.item_id} · cost {money(l.cost_each_usd, true)}
                    {l.quantity > 1 ? ' each' : ''}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {money(l.price_usd * l.quantity)}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Card>

        <Card title="Money" action={!cancelled && <Button size="small" onClick={() => setPaying(true)}>Add payment</Button>}>
          <Row label="Fish" value={money(order.lines.reduce((s, l) => s + l.price_usd * l.quantity, 0))} />
          {order.shipping_charged_usd > 0 && <Row label="Shipping charged" value={money(order.shipping_charged_usd)} />}
          {order.discount_usd > 0 && <Row label="Discount" value={`−${money(order.discount_usd)}`} />}
          <Row label="Total" value={money(order.total_usd)} strong />
          <Divider sx={{ my: 1 }} />
          {order.payments.map((p) => (
            <Row
              key={p.id}
              label={`${p.kind === 'deposit' ? 'Deposit' : p.kind === 'refund' ? 'Refund' : 'Paid'} · ${METHOD_LABEL[p.method]} · ${shortDate(p.at)}${p.reference ? ` · #${p.reference}` : ''}`}
              value={`${p.kind === 'refund' ? '−' : ''}${money(p.amount_usd)}`}
            />
          ))}
          <Row
            label={order.balance_usd < -0.004 ? 'Refund due' : 'Balance owed'}
            value={money(Math.abs(order.balance_usd))}
            strong
            tone={order.balance_usd > 0.004 ? 'warning.main' : order.balance_usd < -0.004 ? 'error.main' : 'success.main'}
          />
        </Card>

        <Card
          title="Profit"
          action={
            <Button size="small" onClick={() => setCosts(Object.fromEntries(Object.entries(order.costs).map(([k, v]) => [k, v ? String(v) : ''])) as Record<keyof OrderCosts, string>)}>
              Edit costs
            </Button>
          }
        >
          <Row label="Fish cost (landed)" value={money(order.fish_cost_usd)} />
          <Row label="Shipping label, box, fees" value={money(extra)} />
          <Row label="Profit" value={money(order.profit_usd)} strong tone={order.profit_usd < 0 ? 'warning.main' : 'success.main'} />
        </Card>

        <Card title={order.pickup ? 'Pickup' : 'Ship to'}>
          {order.pickup ? (
            <Typography variant="body2">Buyer picks up.</Typography>
          ) : a && (a.line1 || a.city) ? (
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
              {[a.name, a.line1, a.line2, [a.city, a.state, a.zip].filter(Boolean).join(', ')].filter(Boolean).join('\n')}
            </Typography>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No address yet.
            </Typography>
          )}
          {order.notes && (
            <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
              {order.notes}
            </Typography>
          )}
        </Card>

        {!cancelled && order.status !== 'delivered' && (
          <Button color="error" onClick={() => setConfirmCancel(true)} sx={{ alignSelf: 'flex-start' }}>
            Cancel order
          </Button>
        )}
      </Stack>

      {paying && <PaymentDialog order={order} onClose={() => setPaying(false)} onSaved={(o) => (setOrder(o), setPaying(false), setToast('Payment recorded'))} />}

      <Dialog open={costs !== null} onClose={() => setCosts(null)} fullWidth maxWidth="xs">
        <DialogTitle>Your costs for this order</DialogTitle>
        <DialogContent>
          <Stack sx={{ gap: 2, pt: 1 }}>
            {(
              [
                ['shipping_label', 'Shipping label'],
                ['box', 'Box, bags, oxygen'],
                ['fees', 'Card / Shopify fees'],
                ['other', 'Other'],
              ] as [keyof OrderCosts, string][]
            ).map(([k, label]) => (
              <TextField key={k} size="small" type="number" label={label} value={costs?.[k] ?? ''} onChange={(e) => setCosts((c) => c && { ...c, [k]: e.target.value })} slotProps={dollar} />
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCosts(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              const body = Object.fromEntries(Object.entries(costs ?? {}).map(([k, v]) => [k, num(v) ?? 0])) as unknown as OrderCosts
              setCosts(null)
              void run(updateOrder(order.code, { costs: body }), 'Saved')
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmCancel} onClose={() => setConfirmCancel(false)}>
        <DialogTitle>Cancel {order.code}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            The fish go back in stock. {order.paid_usd > 0 ? `${money(order.paid_usd)} was paid, so it will show as a refund due.` : ''}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmCancel(false)}>Keep order</Button>
          <Button color="error" variant="contained" onClick={() => (setConfirmCancel(false), void run(changeOrderStatus(order.code, 'cancelled'), 'Cancelled'))}>
            Cancel order
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={toast !== null} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
    </Box>
  )
}

function PaymentDialog({ order, onClose, onSaved }: { order: Order; onClose: () => void; onSaved: (o: Order) => void }) {
  const owed = order.balance_usd
  const [amount, setAmount] = useState(owed > 0 ? String(owed) : '')
  const [method, setMethod] = useState<PayMethod>('zelle')
  const [kind, setKind] = useState<PayKind>(owed < 0 ? 'refund' : 'payment')
  const [reference, setReference] = useState('')
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    const n = num(amount)
    if (!n || n <= 0) return setError('Enter the amount')
    try {
      onSaved(await addOrderPayment(order.code, { amount_usd: n, method, kind, reference: reference.trim() || null }))
    } catch (e) {
      setError((e as Error).message)
    }
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Record payment</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <TextField size="small" type="number" label="Amount" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} slotProps={dollar} />
          <Stack direction="row" sx={{ gap: 1.5 }}>
            <SelectField label="By" value={method} onChange={setMethod} options={METHOD_LABEL} />
            <TextField select size="small" fullWidth label="Type" value={kind} onChange={(e) => setKind(e.target.value as PayKind)}>
              <MenuItem value="payment">Payment</MenuItem>
              <MenuItem value="deposit">Deposit</MenuItem>
              <MenuItem value="refund">Refund (money back)</MenuItem>
            </TextField>
          </Stack>
          <TextField size="small" label="Confirmation #" value={reference} onChange={(e) => setReference(e.target.value)} />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  )
}
