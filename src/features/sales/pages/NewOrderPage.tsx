import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CloseIcon from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom'
import { fetchItem, fetchItems } from '../../inventory/api'
import { Thumb, coverPhoto, money, num } from '../../inventory/shared'
import type { Item } from '../../inventory/types'
import { createOrder, fetchCustomer } from '../api'
import { CHANNEL_LABEL, CustomerPicker, SelectField } from '../shared'
import type { Address, Channel, Customer } from '../types'

interface DraftLine {
  item: Item
  quantity: string
  price: string
}

const dollar = { input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }

/** Best price for this buyer: member price for members/wholesale, else asking. */
function priceFor(item: Item, customer: Customer | null): number | null | undefined {
  const member = customer?.tags.some((t) => t === 'member' || t === 'wholesale')
  return member && item.member_price != null ? item.member_price : item.price
}

export default function NewOrderPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [channel, setChannel] = useState<Channel>('telegram')
  const [lines, setLines] = useState<DraftLine[]>([])
  const [shipping, setShipping] = useState('')
  const [discount, setDiscount] = useState('')
  const [pickup, setPickup] = useState(false)
  const [address, setAddress] = useState<Address>({})
  const [notes, setNotes] = useState('')
  const [search, setSearch] = useState('')
  const [options, setOptions] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)
  const [override, setOverride] = useState(false)
  const [busy, setBusy] = useState(false)
  // Draw the form once any pre-filled fish/buyer has loaded, so labels sit right.
  const [ready, setReady] = useState(!params.get('item') && !params.get('customer'))

  useEffect(() => {
    const code = params.get('item')
    const cust = params.get('customer')
    Promise.all([code ? fetchItem(code) : null, cust ? fetchCustomer(cust) : null])
      .then(([it, c]) => {
        if (c) {
          setCustomer(c)
          setAddress((a) => ({ ...a, name: a.name || c.name }))
        }
        if (it) setLines([{ item: it, quantity: '1', price: String(priceFor(it, c) ?? '') }])
      })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [params])

  // Members get member prices on lines that still show the asking price.
  const chooseCustomer = (c: Customer | null) => {
    setCustomer(c)
    setLines((ls) => ls.map((l) => (l.price === String(l.item.price ?? '') ? { ...l, price: String(priceFor(l.item, c) ?? '') } : l)))
    if (c && !address.name) setAddress((a) => ({ ...a, name: c.name }))
  }

  useEffect(() => {
    const t = window.setTimeout(() => {
      fetchItems({ on_hand: 'true', ...(search ? { q: search } : {}), limit: '30' })
        .then(setOptions)
        .catch(() => {})
    }, 250)
    return () => window.clearTimeout(t)
  }, [search])

  const add = (it: Item | null) => {
    if (!it || lines.some((l) => l.item.id === it.id)) return
    setLines((ls) => [...ls, { item: it, quantity: '1', price: String(priceFor(it, customer) ?? '') }])
    setSearch('')
  }
  const setLine = (i: number, patch: Partial<DraftLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))

  const subtotal = lines.reduce((s, l) => s + (num(l.quantity) ?? 0) * (num(l.price) ?? 0), 0)
  const total = subtotal + (num(shipping) ?? 0) - (num(discount) ?? 0)
  const cost = lines.reduce((s, l) => s + (num(l.quantity) ?? 0) * (l.item.cost?.each_usd ?? 0), 0)
  const heldForOther = lines.find((l) => l.item.hold && l.item.hold.customer_id !== customer?.id)

  const save = async () => {
    if (!customer) return setError('Pick the customer')
    if (!lines.length) return setError('Add at least one fish')
    if (lines.some((l) => num(l.price) === null)) return setError('Every fish needs a price')
    setBusy(true)
    setError(null)
    try {
      const order = await createOrder({
        customer_id: customer.id,
        channel,
        lines: lines.map((l) => ({ item_id: l.item.code, quantity: num(l.quantity) ?? 1, price_usd: num(l.price)! })),
        shipping_charged_usd: pickup ? 0 : (num(shipping) ?? 0),
        discount_usd: num(discount) ?? 0,
        pickup,
        ship_to: pickup ? null : address,
        notes: notes.trim() || null,
        override_hold: override,
      })
      navigate(`/sales/orders/${order.code}`, { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const addr = (k: keyof Address, label: string, sx?: object) => (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={address[k] ?? ''}
      onChange={(e) => setAddress({ ...address, [k]: e.target.value })}
      sx={sx}
      slotProps={{ inputLabel: { shrink: address[k] ? true : undefined } }}
    />
  )

  return (
    <Box sx={{ maxWidth: 680 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
        <IconButton component={RouterLink} to="/sales" aria-label="Back to sales">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontSize: { xs: 26, sm: 32 } }}>
          New sale
        </Typography>
      </Stack>
      {!ready ? (
        <Skeleton variant="rounded" height={420} />
      ) : (
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack sx={{ gap: 2 }}>
          <CustomerPicker value={customer} onChange={chooseCustomer} label="Buyer" />
          <SelectField label="Sold through" value={channel} onChange={setChannel} options={CHANNEL_LABEL} />

          <Divider />
          <Typography variant="subtitle2">Fish</Typography>
          {lines.map((l, i) => (
            <Stack key={l.item.id} direction="row" sx={{ gap: 1.25, alignItems: 'center' }}>
              <Thumb photo={coverPhoto(l.item.photos)} size={40} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {l.item.variety}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap component="div">
                  {l.item.code} · cost {money(l.item.cost?.each_usd, true)}
                  {l.item.kind === 'tosai' ? ` · ${l.item.quantity} left` : ''}
                </Typography>
              </Box>
              {l.item.kind === 'tosai' && (
                <TextField size="small" type="number" label="Qty" value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} sx={{ width: 70 }} />
              )}
              <TextField
                size="small"
                type="number"
                label={l.item.kind === 'tosai' ? 'Each' : 'Price'}
                value={l.price}
                onChange={(e) => setLine(i, { price: e.target.value })}
                sx={{ width: 110 }}
                slotProps={dollar}
              />
              <IconButton size="small" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Remove">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
          ))}
          <Autocomplete
            size="small"
            value={null}
            options={options.filter((o) => !lines.some((l) => l.item.id === o.id))}
            filterOptions={(x) => x}
            getOptionLabel={(o) => `${o.code} ${o.variety}`}
            onChange={(_, v) => add(v)}
            inputValue={search}
            onInputChange={(_, v, reason) => reason !== 'reset' && setSearch(v)}
            renderOption={({ key, ...props }, o) => (
              <li key={key} {...props}>
                <Stack direction="row" sx={{ gap: 1, alignItems: 'center', minWidth: 0 }}>
                  <Thumb photo={coverPhoto(o.photos)} size={28} />
                  <Typography variant="body2" noWrap>
                    <b>{o.code}</b> {o.variety} {o.price != null ? `· ${money(o.price, true)}` : ''} {o.hold ? `· held for ${o.hold.customer_name}` : ''}
                  </Typography>
                </Stack>
              </li>
            )}
            renderInput={(p) => <TextField {...p} label="Add a fish" placeholder="Code or variety" />}
          />

          <Divider />
          <FormControlLabel control={<Switch checked={pickup} onChange={(e) => setPickup(e.target.checked)} />} label="Picking up (no shipping)" />
          {!pickup && (
            <>
              <Stack direction="row" sx={{ gap: 1.5 }}>
                {addr('name', 'Ship to (name)')}
                <TextField size="small" type="number" label="Shipping charged" value={shipping} onChange={(e) => setShipping(e.target.value)} sx={{ width: 170, flexShrink: 0 }} slotProps={dollar} />
              </Stack>
              {addr('line1', 'Address')}
              {addr('line2', 'Apt / suite')}
              <Stack direction="row" sx={{ gap: 1.5 }}>
                {addr('city', 'City')}
                {addr('state', 'State', { width: 90, flexShrink: 0 })}
                {addr('zip', 'ZIP', { width: 110, flexShrink: 0 })}
              </Stack>
            </>
          )}
          <Stack direction="row" sx={{ gap: 1.5 }}>
            <TextField size="small" type="number" label="Discount" value={discount} onChange={(e) => setDiscount(e.target.value)} sx={{ width: 150 }} slotProps={dollar} />
            <TextField size="small" fullWidth label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Stack>

          <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: '14px' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography sx={{ fontWeight: 650 }}>Total</Typography>
              <Typography sx={{ fontWeight: 650 }}>{money(total)}</Typography>
            </Stack>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Fish cost · profit before shipping costs
              </Typography>
              <Typography variant="body2" sx={{ color: total - cost < 0 ? 'warning.main' : 'text.secondary' }}>
                {money(cost, true)} · {money(total - cost, true)}
              </Typography>
            </Stack>
          </Paper>

          {heldForOther && (
            <FormControlLabel
              control={<Checkbox checked={override} onChange={(e) => setOverride(e.target.checked)} />}
              label={`${heldForOther.item.code} is on hold for ${heldForOther.item.hold!.customer_name}. Sell anyway and drop that hold.`}
            />
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <Button variant="contained" size="large" disabled={busy} onClick={save} sx={{ borderRadius: 999 }}>
            Create order
          </Button>
          <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center' }}>
            The fish come out of stock right away, so they can't be sold twice. Any deposit they paid to hold a fish counts toward this order.
          </Typography>
        </Stack>
      </Paper>
      )}
    </Box>
  )
}
