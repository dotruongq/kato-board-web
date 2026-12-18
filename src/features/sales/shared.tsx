import Autocomplete from '@mui/material/Autocomplete'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { createCustomer, fetchCustomers } from './api'
import type { Channel, Customer, CustomerIn, InquiryStatus, Language, OrderStatus, PayMethod } from './types'

export const CHANNEL_LABEL: Record<Channel, string> = {
  telegram: 'Telegram',
  facebook: 'Facebook',
  instagram: 'Instagram',
  shopify: 'Website',
  sms: 'Text',
  phone: 'Phone call',
  in_person: 'In person',
  email: 'Email',
  other: 'Other',
}
export const LANGUAGE_LABEL: Record<Language, string> = { en: 'English', ja: '日本語', vi: 'Tiếng Việt' }
export const METHOD_LABEL: Record<PayMethod, string> = {
  zelle: 'Zelle',
  shopify: 'Shopify',
  cash: 'Cash',
  card: 'Card',
  venmo: 'Venmo',
  paypal: 'PayPal',
  other: 'Other',
}
export const INQUIRY_LABEL: Record<InquiryStatus, string> = {
  open: 'Asked',
  offered: 'Made offer',
  holding: 'Holding',
  won: 'Bought',
  lost: 'Missed out',
  passed: 'Passed',
}
export const ORDER_LABEL: Record<OrderStatus, string> = {
  open: 'Awaiting payment',
  paid: 'Paid · to pack',
  packed: 'Packed · to ship',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}
type ChipColor = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'
const ORDER_COLOR: Record<OrderStatus, ChipColor> = {
  open: 'warning',
  paid: 'primary',
  packed: 'secondary',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'default',
}
export function OrderChip({ status }: { status: OrderStatus }) {
  return <Chip size="small" variant="outlined" color={ORDER_COLOR[status]} label={ORDER_LABEL[status]} />
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  sx,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: Record<T, string>
  sx?: object
}) {
  return (
    <TextField select size="small" label={label} value={value} onChange={(e) => onChange(e.target.value as T)} fullWidth sx={sx}>
      {(Object.keys(options) as T[]).map((k) => (
        <MenuItem key={k} value={k}>
          {options[k]}
        </MenuItem>
      ))}
    </TextField>
  )
}

export const emptyCustomer = (): CustomerIn => ({ name: '', phone: '', email: '', language: 'en', handles: {}, city: '', tags: [], notes: '' })

/** Name, phone, language and handles. Used for new customers and editing. */
export function CustomerFields({ value, onChange }: { value: CustomerIn; onChange: (c: CustomerIn) => void }) {
  const set = (patch: Partial<CustomerIn>) => onChange({ ...value, ...patch })
  const handle = (k: string, label: string) => (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={value.handles[k] ?? ''}
      onChange={(e) => set({ handles: { ...value.handles, [k]: e.target.value } })}
    />
  )
  return (
    <Stack sx={{ gap: 2 }}>
      <TextField size="small" label="Name" autoFocus value={value.name} onChange={(e) => set({ name: e.target.value })} />
      <Stack direction="row" sx={{ gap: 1.5 }}>
        <TextField
          size="small"
          fullWidth
          label="Phone"
          type="tel"
          value={value.phone ?? ''}
          helperText="US 10 digits, or +81 / +84 ..."
          onChange={(e) => set({ phone: e.target.value })}
        />
        <SelectField label="Language" value={value.language} onChange={(language) => set({ language })} options={LANGUAGE_LABEL} sx={{ width: 150, flexShrink: 0 }} />
      </Stack>
      <TextField size="small" label="Email" type="email" value={value.email ?? ''} onChange={(e) => set({ email: e.target.value })} />
      <Stack direction="row" sx={{ gap: 1.5 }}>
        {handle('telegram', 'Telegram')}
        {handle('facebook', 'Facebook')}
      </Stack>
      <Stack direction="row" sx={{ gap: 1.5 }}>
        {handle('instagram', 'Instagram')}
        <TextField size="small" fullWidth label="City / state" value={value.city ?? ''} onChange={(e) => set({ city: e.target.value })} />
      </Stack>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Tags
        </Typography>
        {['member', 'wholesale', 'vip'].map((t) => {
          const on = value.tags.includes(t)
          return (
            <Chip
              key={t}
              label={t}
              size="small"
              color={on ? 'primary' : 'default'}
              variant={on ? 'filled' : 'outlined'}
              onClick={() => set({ tags: on ? value.tags.filter((x) => x !== t) : [...value.tags, t] })}
            />
          )
        })}
      </Stack>
      <TextField size="small" label="Notes" multiline minRows={2} value={value.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} />
    </Stack>
  )
}

/** Clean up a form before sending: drop empty handles and blank strings. */
export function cleanCustomer(c: CustomerIn): CustomerIn {
  const handles = Object.fromEntries(Object.entries(c.handles).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]))
  return {
    ...c,
    name: c.name.trim(),
    phone: c.phone?.trim() || null,
    email: c.email?.trim() || null,
    city: c.city?.trim() || null,
    notes: c.notes?.trim() || null,
    handles,
  }
}

/** Search customers by name, phone, handle; or add a new one on the spot. */
export function CustomerPicker({
  value,
  onChange,
  label = 'Customer',
}: {
  value: Customer | null
  onChange: (c: Customer | null) => void
  label?: string
}) {
  const [input, setInput] = useState('')
  const [options, setOptions] = useState<Customer[]>([])
  const [adding, setAdding] = useState<CustomerIn | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      fetchCustomers(input || undefined).then(setOptions).catch(() => {})
    }, 250)
    return () => window.clearTimeout(t)
  }, [input])

  const save = async () => {
    if (!adding?.name.trim()) return setError('Enter a name')
    try {
      const c = await createCustomer(cleanCustomer(adding))
      onChange(c)
      setAdding(null)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'flex-start' }}>
        <Autocomplete
          fullWidth
          size="small"
          value={value}
          options={options}
          filterOptions={(x) => x}
          getOptionLabel={(c) => c.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          onChange={(_, c) => onChange(c)}
          onInputChange={(_, v, reason) => reason === 'input' && setInput(v)}
          renderOption={({ key, ...props }, c) => (
            <li key={key} {...props}>
              <Stack sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {c.name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap>
                  {[formatPhone(c.phone), c.handles.telegram, c.city].filter(Boolean).join(' · ') || c.code}
                </Typography>
              </Stack>
            </li>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label={label}
              placeholder="Name, phone or @handle"
              slotProps={{ ...params.slotProps, inputLabel: { ...params.slotProps?.inputLabel, shrink: value ? true : undefined } }}
            />
          )}
        />
        <Button
          variant="outlined"
          onClick={() => setAdding({ ...emptyCustomer(), name: /\d/.test(input) ? '' : input, phone: /\d{3}/.test(input) ? input : '' })}
          sx={{ flexShrink: 0, height: 40, borderRadius: 999 }}
        >
          New
        </Button>
      </Stack>
      <Dialog open={adding !== null} onClose={() => setAdding(null)} fullWidth maxWidth="sm">
        <DialogTitle>New customer</DialogTitle>
        <DialogContent>
          <Stack sx={{ pt: 1, gap: 2 }}>
            {adding && <CustomerFields value={adding} onChange={setAdding} />}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdding(null)}>Cancel</Button>
          <Button variant="contained" onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

const SECTIONS = [
  { to: '/sales', label: 'Orders' },
  { to: '/sales/inquiries', label: 'Inquiries' },
  { to: '/sales/customers', label: 'Customers' },
  { to: '/sales/members', label: 'Members' },
  { to: '/sales/wishlists', label: 'Wishlists' },
]

export function SalesTabs() {
  const { pathname } = useLocation()
  const current = SECTIONS.findLast((s) => pathname.startsWith(s.to))?.to ?? '/sales'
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

/** +17145550142 → (714) 555-0142; other countries stay in +form. */
export function formatPhone(p: string | null | undefined): string {
  if (!p) return ''
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(p)
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : p
}

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' })
