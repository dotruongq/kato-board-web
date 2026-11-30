import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { num } from './shared'
import type { ImportSummary, ItemIn, Location, Sex } from './types'

/** Form state: numbers kept as text while typing. */
export interface ItemDraft {
  kind: ItemIn['kind']
  variety: string
  breeder: string
  size_cm: string
  sex: Sex
  born_year: string
  import_id: string
  location_id: string
  purchase_cost: string
  quantity_start: string
  price: string
  member_price: string
  notes: string
}

export const emptyDraft = (over: Partial<ItemDraft> = {}): ItemDraft => ({
  kind: 'koi',
  variety: '',
  breeder: '',
  size_cm: '',
  sex: 'unknown',
  born_year: '',
  import_id: '',
  location_id: '',
  purchase_cost: '',
  quantity_start: '',
  price: '',
  member_price: '',
  notes: '',
  ...over,
})

export function draftFrom(item: ItemIn): ItemDraft {
  const s = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v))
  return {
    kind: item.kind,
    variety: item.variety,
    breeder: item.breeder ?? '',
    size_cm: s(item.size_cm),
    sex: item.sex,
    born_year: s(item.born_year),
    import_id: item.import_id ?? '',
    location_id: item.location_id ?? '',
    purchase_cost: s(item.purchase_cost),
    quantity_start: s(item.quantity_start),
    price: s(item.price),
    member_price: s(item.member_price),
    notes: item.notes ?? '',
  }
}

export function toItemIn(d: ItemDraft): ItemIn {
  return {
    kind: d.kind,
    variety: d.variety.trim(),
    breeder: d.breeder.trim() || null,
    size_cm: num(d.size_cm),
    sex: d.sex,
    born_year: num(d.born_year),
    import_id: d.import_id || null,
    location_id: d.location_id || null,
    purchase_cost: num(d.purchase_cost) ?? 0,
    quantity_start: d.kind === 'tosai' ? (num(d.quantity_start) ?? 1) : 1,
    price: num(d.price),
    member_price: num(d.member_price),
    notes: d.notes.trim() || null,
    tags: [],
  }
}

export function draftProblem(d: ItemDraft): string | null {
  if (!d.variety.trim()) return 'Enter the variety'
  if (d.kind === 'tosai' && !(num(d.quantity_start)! >= 1)) return 'Enter how many tosai are in the lot'
  return null
}

export function ItemForm({
  draft,
  onChange,
  imports,
  locations,
  editing = false,
  fromLot,
}: {
  draft: ItemDraft
  onChange: (d: ItemDraft) => void
  imports: ImportSummary[]
  locations: Location[]
  editing?: boolean
  /** Set for a koi picked out of a tosai lot: its cost and import come from the lot. */
  fromLot?: string | null
}) {
  const set = (patch: Partial<ItemDraft>) => onChange({ ...draft, ...patch })
  const imp = imports.find((i) => i.id === draft.import_id)
  const currency = imp?.currency ?? 'USD'
  const tosai = draft.kind === 'tosai'
  const field = (name: keyof ItemDraft, label: string, extra: object = {}) => (
    <TextField
      size="small"
      label={label}
      value={draft[name]}
      onChange={(e) => set({ [name]: e.target.value } as Partial<ItemDraft>)}
      fullWidth
      {...extra}
    />
  )
  const numeric = { type: 'number', slotProps: { htmlInput: { inputMode: 'decimal', step: 'any' } } }
  const dollars = (label: string) => ({
    ...numeric,
    slotProps: { ...numeric.slotProps, input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } },
    helperText: label,
  })

  return (
    <Stack sx={{ gap: 2 }}>
      {!editing && (
        <ToggleButtonGroup exclusive fullWidth size="small" value={draft.kind} onChange={(_, v) => v && set({ kind: v })}>
          <ToggleButton value="koi">One koi</ToggleButton>
          <ToggleButton value="tosai">Tosai lot</ToggleButton>
        </ToggleButtonGroup>
      )}
      <Stack direction="row" sx={{ gap: 1.5 }}>
        {field('variety', tosai ? 'Variety (e.g. Showa tosai)' : 'Variety', { required: true, autoFocus: !editing })}
        {tosai && !editing && field('quantity_start', 'How many', { ...numeric, sx: { width: 130 } })}
      </Stack>
      <Stack direction="row" sx={{ gap: 1.5 }}>
        {field('breeder', 'Breeder')}
        {field('size_cm', tosai ? 'Size (cm, avg)' : 'Size (cm)', { ...numeric, sx: { width: 150, flexShrink: 0 } })}
      </Stack>
      {!tosai && (
        <Stack direction="row" sx={{ gap: 1.5 }}>
          <TextField select size="small" label="Sex" value={draft.sex} onChange={(e) => set({ sex: e.target.value as Sex })} fullWidth>
            <MenuItem value="unknown">Unknown</MenuItem>
            <MenuItem value="female">Female</MenuItem>
            <MenuItem value="male">Male</MenuItem>
          </TextField>
          {field('born_year', 'Born (year)', numeric)}
        </Stack>
      )}
      <Stack direction="row" sx={{ gap: 1.5 }}>
        {!fromLot && (
        <TextField select size="small" label="Import" value={draft.import_id} onChange={(e) => set({ import_id: e.target.value })} fullWidth>
          <MenuItem value="">None (bought locally)</MenuItem>
          {imports.map((i) => (
            <MenuItem key={i.id} value={i.id}>
              {i.code} · {i.supplier}
              {i.arrived_on ? ` · ${i.arrived_on}` : ''}
            </MenuItem>
          ))}
        </TextField>
        )}
        <TextField select size="small" label="Pond / tank" value={draft.location_id} onChange={(e) => set({ location_id: e.target.value })} fullWidth>
          <MenuItem value="">Not set</MenuItem>
          {locations.map((l) => (
            <MenuItem key={l.id} value={l.id}>
              {l.name}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      {fromLot ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Picked out of lot {fromLot}, so it costs the lot's price per fish.
        </Typography>
      ) : field('purchase_cost', tosai ? `Paid for the whole lot (${currency})` : `Paid (${currency})`, {
        ...numeric,
        helperText: imp
          ? `Converted at ${imp.fx_rate} USD per ${currency}; the import's freight and fees are added on top.`
          : 'In USD.',
      })}

      <Typography variant="subtitle2" sx={{ mb: -1 }}>
        Selling price
      </Typography>
      <Stack direction="row" sx={{ gap: 1.5 }}>
        {field('price', 'Price', dollars(tosai ? 'Each fish' : 'Asking'))}
        {field('member_price', 'Member price', dollars('Optional'))}
      </Stack>
      {field('notes', 'Notes', { multiline: true, minRows: 2 })}
    </Stack>
  )
}
