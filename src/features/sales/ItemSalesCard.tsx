import AddIcon from '@mui/icons-material/Add'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { money, num } from '../inventory/shared'
import type { ItemDetail } from '../inventory/types'
import { createInquiry, fetchInquiries, placeHold, releaseHold, updateInquiry } from './api'
import { CHANNEL_LABEL, CustomerPicker, INQUIRY_LABEL, METHOD_LABEL, SelectField, shortDate } from './shared'
import type { Channel, Customer, Inquiry, PayMethod } from './types'

const GONE = ['sold', 'packed', 'shipped', 'delivered', 'died']

/** On a koi's page: who asked about it (first come first), holds, and selling it. */
export function ItemSalesCard({ item, onChanged, notify }: { item: ItemDetail; onChanged: () => void; notify: (m: string) => void }) {
  const navigate = useNavigate()
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [asking, setAsking] = useState(false)
  const [holdFor, setHoldFor] = useState<Customer | { id: string; name: string } | null | false>(false)
  const [menu, setMenu] = useState<{ el: HTMLElement; inq: Inquiry } | null>(null)

  const load = useCallback(() => {
    fetchInquiries({ item_id: item.code }).then(setInquiries).catch(() => {})
  }, [item.code])
  useEffect(load, [load, item.updated_at])

  const available = !GONE.includes(item.status) && item.quantity > 0
  const sell = (customerId?: string) =>
    navigate(`/sales/orders/new?item=${item.code}${customerId ? `&customer=${customerId}` : ''}`)

  const release = async () => {
    await releaseHold(item.code).catch((e: Error) => notify(e.message))
    onChanged()
  }
  const setStatus = async (inq: Inquiry, status: Inquiry['status']) => {
    setMenu(null)
    await updateInquiry(inq.id, { status }).catch((e: Error) => notify(e.message))
    load()
    onChanged()
  }

  const active = inquiries.filter((i) => ['open', 'offered', 'holding'].includes(i.status))
  const closed = inquiries.filter((i) => !active.includes(i))

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1.5, gap: 1 }}>
        <Typography variant="h6" sx={{ flex: 1, fontSize: 17 }}>
          Buyers
        </Typography>
        {available && (
          <Button size="small" startIcon={<AddIcon />} onClick={() => setAsking(true)} sx={{ borderRadius: 999 }}>
            Inquiry
          </Button>
        )}
      </Stack>

      {item.order_id && (
        <Alert severity="success" sx={{ mb: 1.5 }} action={<Button component={RouterLink} to={`/sales/orders/${item.order_id}`}>Open</Button>}>
          Sold in order {item.order_id}
        </Alert>
      )}

      {item.hold && (
        <Alert icon={<LockOutlinedIcon />} severity="info" sx={{ mb: 1.5, alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            On hold for {item.hold.customer_name}
          </Typography>
          <Typography variant="body2">
            {item.hold.deposit_usd ? `${money(item.hold.deposit_usd, true)} deposit` : 'No deposit'}
            {item.hold.until ? ` · until ${item.hold.until}` : ''}
          </Typography>
          <Stack direction="row" sx={{ gap: 1, mt: 1 }}>
            <Button size="small" variant="contained" onClick={() => sell(item.hold!.customer_id)}>
              Sell to {item.hold.customer_name.split(' ')[0]}
            </Button>
            <Button size="small" onClick={release}>
              Release hold
            </Button>
          </Stack>
        </Alert>
      )}

      {inquiries.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: available ? 1.5 : 0 }}>
          Nobody has asked yet. Add each person who asks, from any channel, to keep the line in order.
        </Typography>
      ) : (
        <Stack sx={{ gap: 0.5, mb: 1.5 }}>
          {[...active, ...closed].map((inq) => {
            const place = active.indexOf(inq)
            return (
              <Stack key={inq.id} direction="row" sx={{ alignItems: 'center', gap: 1.25, py: 0.5, opacity: place < 0 ? 0.55 : 1 }}>
                <Box sx={{ width: 22, textAlign: 'center', color: 'text.secondary', fontWeight: 600, fontSize: 13 }}>
                  {place >= 0 ? place + 1 : ''}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    variant="body2"
                    component={RouterLink}
                    to={`/sales/customers/${inq.customer_id}`}
                    sx={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}
                  >
                    {inq.customer_name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                    {inq.offer_usd ? `Offered ${money(inq.offer_usd, true)} · ` : ''}
                    {CHANNEL_LABEL[inq.channel]} · {shortDate(inq.created_at)}
                    {inq.message ? ` · “${inq.message}”` : ''}
                  </Typography>
                </Box>
                <Chip size="small" variant="outlined" label={INQUIRY_LABEL[inq.status]} color={inq.status === 'holding' ? 'info' : inq.status === 'won' ? 'success' : 'default'} />
                {available && place >= 0 && (
                  <IconButton size="small" onClick={(e) => setMenu({ el: e.currentTarget, inq })} aria-label="Actions">
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                )}
              </Stack>
            )
          })}
        </Stack>
      )}

      {available && !item.hold && (
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => sell()} sx={{ borderRadius: 999 }}>
            {item.kind === 'tosai' ? 'Sell from lot' : 'Sell'}
          </Button>
          {item.kind === 'koi' && (
            <Button variant="outlined" onClick={() => setHoldFor(null)} sx={{ borderRadius: 999 }}>
              Hold for someone
            </Button>
          )}
        </Stack>
      )}

      <Menu anchorEl={menu?.el} open={menu !== null} onClose={() => setMenu(null)}>
        <MenuItem onClick={() => menu && (setMenu(null), sell(menu.inq.customer_id))}>Sell to {menu?.inq.customer_name}</MenuItem>
        {item.kind === 'koi' && !item.hold && (
          <MenuItem onClick={() => menu && (setMenu(null), setHoldFor({ id: menu.inq.customer_id, name: menu.inq.customer_name ?? '' }))}>
            Hold for them
          </MenuItem>
        )}
        <MenuItem onClick={() => menu && setStatus(menu.inq, 'passed')}>They passed</MenuItem>
      </Menu>

      {asking && <InquiryDialog itemCode={item.code} onClose={() => setAsking(false)} onSaved={(list) => (setInquiries(list), setAsking(false), onChanged())} notify={notify} />}
      {holdFor !== false && (
        <HoldDialog
          itemCode={item.code}
          customer={holdFor}
          onClose={() => setHoldFor(false)}
          onSaved={() => (setHoldFor(false), load(), onChanged())}
        />
      )}
    </Paper>
  )
}

function InquiryDialog({
  itemCode,
  onClose,
  onSaved,
  notify,
}: {
  itemCode: string
  onClose: () => void
  onSaved: (list: Inquiry[]) => void
  notify: (m: string) => void
}) {
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [channel, setChannel] = useState<Channel>('telegram')
  const [offer, setOffer] = useState('')
  const [message, setMessage] = useState('')
  const save = async () => {
    if (!customer) return notify('Pick or add the customer')
    try {
      onSaved(await createInquiry({ item_id: itemCode, customer_id: customer.id, channel, offer_usd: num(offer), message: message.trim() || null }))
    } catch (e) {
      notify((e as Error).message)
    }
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Someone asked about {itemCode}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <CustomerPicker value={customer} onChange={setCustomer} />
          <Stack direction="row" sx={{ gap: 1.5 }}>
            <SelectField label="Where" value={channel} onChange={setChannel} options={CHANNEL_LABEL} />
            <TextField
              size="small"
              fullWidth
              label="Offer"
              type="number"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
            />
          </Stack>
          <TextField size="small" label="What they said" multiline minRows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save}>
          Add to the line
        </Button>
      </DialogActions>
    </Dialog>
  )
}

function HoldDialog({
  itemCode,
  customer,
  onClose,
  onSaved,
}: {
  itemCode: string
  customer: Customer | { id: string; name: string } | null
  onClose: () => void
  onSaved: () => void
}) {
  const [who, setWho] = useState<Customer | null>(customer && 'code' in customer ? customer : null)
  const [deposit, setDeposit] = useState('')
  const [method, setMethod] = useState<PayMethod>('zelle')
  const [reference, setReference] = useState('')
  const [until, setUntil] = useState(() => new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10))
  const [error, setError] = useState<string | null>(null)
  const fixed = customer && !('code' in customer) ? customer : null

  const save = async () => {
    const id = fixed?.id ?? who?.id
    if (!id) return setError('Pick who it is for')
    try {
      await placeHold(itemCode, { customer_id: id, deposit_usd: num(deposit) ?? 0, method, reference: reference.trim() || null, until: until || null })
      onSaved()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Hold {itemCode}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          {fixed ? <Typography sx={{ fontWeight: 600 }}>For {fixed.name}</Typography> : <CustomerPicker value={who} onChange={setWho} label="For" />}
          <Stack direction="row" sx={{ gap: 1.5 }}>
            <TextField
              size="small"
              fullWidth
              label="Deposit"
              type="number"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
            />
            <SelectField label="Paid by" value={method} onChange={setMethod} options={METHOD_LABEL} />
          </Stack>
          <Stack direction="row" sx={{ gap: 1.5 }}>
            <TextField size="small" fullWidth label="Confirmation #" value={reference} onChange={(e) => setReference(e.target.value)} />
            <TextField
              size="small"
              fullWidth
              type="date"
              label="Hold until"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            While held, no one else can buy it on any channel. The deposit counts toward their order when they buy.
          </Typography>
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save}>
          Hold it
        </Button>
      </DialogActions>
    </Dialog>
  )
}
