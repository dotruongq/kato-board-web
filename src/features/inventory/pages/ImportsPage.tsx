import AddIcon from '@mui/icons-material/Add'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { createImport, fetchImports, updateImport } from '../api'
import { InventoryTabs, money, num } from '../shared'
import type { ImportCosts, ImportIn, ImportSummary } from '../types'

const COST_FIELDS: { key: keyof ImportCosts; label: string }[] = [
  { key: 'freight', label: 'Freight' },
  { key: 'permits', label: 'Permits / broker' },
  { key: 'vet', label: 'Vet' },
  { key: 'boxes', label: 'Boxes / bags' },
  { key: 'other', label: 'Other' },
]

type Draft = Record<'supplier' | 'country' | 'arrived_on' | 'currency' | 'fx_rate' | 'notes' | keyof ImportCosts, string>

const blank: Draft = {
  supplier: '',
  country: 'Japan',
  arrived_on: new Date().toISOString().slice(0, 10),
  currency: 'JPY',
  fx_rate: '0.0067',
  notes: '',
  freight: '',
  permits: '',
  vet: '',
  boxes: '',
  other: '',
}

const fromImport = (i: ImportSummary): Draft => ({
  supplier: i.supplier,
  country: i.country,
  arrived_on: i.arrived_on ?? '',
  currency: i.currency,
  fx_rate: String(i.fx_rate),
  notes: i.notes ?? '',
  ...(Object.fromEntries(COST_FIELDS.map((f) => [f.key, i.costs[f.key] ? String(i.costs[f.key]) : ''])) as Record<keyof ImportCosts, string>),
})

const toImport = (d: Draft): ImportIn => ({
  supplier: d.supplier.trim(),
  country: d.country.trim() || 'Japan',
  arrived_on: d.arrived_on || null,
  currency: d.currency.trim().toUpperCase() || 'USD',
  fx_rate: num(d.fx_rate) ?? 1,
  notes: d.notes.trim() || null,
  costs: Object.fromEntries(COST_FIELDS.map((f) => [f.key, num(d[f.key]) ?? 0])) as unknown as ImportCosts,
})

function ImportCard({ imp, onEdit }: { imp: ImportSummary; onEdit: () => void }) {
  const extras = Object.values(imp.costs).reduce((a, b) => a + b, 0)
  return (
    <Paper variant="outlined" id={imp.code} sx={{ p: 2, scrollMarginTop: 80 }}>
      <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 650 }} noWrap>
            {imp.supplier}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            <Box component="span" sx={{ fontFamily: 'monospace' }}>
              {imp.code}
            </Box>{' '}
            · {imp.country} · {imp.arrived_on ?? 'date not set'}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onEdit} aria-label="Edit import">
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
      </Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 1.5, mt: 1.5 }}>
        <Fact label="Fish" value={`${imp.fish_count} (${imp.on_hand} on hand)`} />
        <Fact label="Bought" value={money(imp.purchase_usd, true)} />
        <Fact label="Freight & fees" value={money(extras, true)} />
        <Fact label="Landed total" value={money(imp.landed_usd, true)} />
        {imp.lost_usd > 0 && <Fact label="Lost (died)" value={money(imp.lost_usd, true)} warn />}
      </Box>
      <Stack direction="row" sx={{ gap: 1, mt: 1.5 }}>
        <Button size="small" component={RouterLink} variant="outlined" to={`/inventory?show=all&import=${imp.code}`} sx={{ borderRadius: 999 }}>
          View fish
        </Button>
        <Button size="small" variant="outlined" startIcon={<AddIcon />} component={RouterLink} to={`/inventory/new?import=${imp.code}`} sx={{ borderRadius: 999 }}>
          Add fish to this import
        </Button>
      </Stack>
    </Paper>
  )
}

function Fact({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 600, color: warn ? 'warning.main' : undefined }}>{value}</Typography>
    </Box>
  )
}

export default function ImportsPage() {
  const imports = usePolling(fetchImports, 5 * 60_000)
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!editing) return
    if (!editing.draft.supplier.trim()) return setError('Enter who you bought from')
    setBusy(true)
    setError(null)
    try {
      const body = toImport(editing.draft)
      await (editing.id ? updateImport(editing.id, body) : createImport(body))
      setEditing(null)
      imports.refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const d = editing?.draft
  const set = (patch: Partial<Draft>) => setEditing((e) => e && { ...e, draft: { ...e.draft, ...patch } })
  const field = (k: keyof Draft, label: string, extra: object = {}) => (
    <TextField size="small" fullWidth label={label} value={d?.[k] ?? ''} onChange={(e) => set({ [k]: e.target.value })} {...extra} />
  )
  const numeric = { type: 'number', slotProps: { htmlInput: { inputMode: 'decimal', step: 'any' } } }

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography variant="h4" sx={{ flex: 1, fontSize: { xs: 26, sm: 32 } }}>
          Inventory
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({ id: null, draft: blank })} sx={{ borderRadius: 999 }}>
          New import
        </Button>
      </Stack>
      <InventoryTabs />
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        One import per shipment. Its freight, permits, vet and box costs are shared across its fish by what each cost, so
        every koi shows its real landed cost.
      </Typography>
      {imports.error && !imports.data && <Alert severity="error">{imports.error.message}</Alert>}
      {!imports.data && !imports.error && <Skeleton variant="rounded" height={160} />}
      {imports.data?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>No imports yet</Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1.5 }}>
        {imports.data?.map((i) => <ImportCard key={i.id} imp={i} onEdit={() => setEditing({ id: i.id, draft: fromImport(i) })} />)}
      </Stack>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.id ? `Edit ${editing.id}` : 'New import'}</DialogTitle>
        <DialogContent>
          <Stack sx={{ gap: 2, pt: 1 }}>
            {field('supplier', 'Bought from (dealer or breeder)', { autoFocus: true })}
            <Stack direction="row" sx={{ gap: 1.5 }}>
              {field('country', 'Country')}
              {field('arrived_on', 'Arrived', { type: 'date', slotProps: { inputLabel: { shrink: true } } })}
            </Stack>
            <Stack direction="row" sx={{ gap: 1.5 }}>
              {field('currency', 'Paid in', { sx: { width: 120 } })}
              {field('fx_rate', `USD per 1 ${d?.currency || 'unit'}`, { ...numeric, helperText: 'JPY is about 0.0067; USD is 1' })}
            </Stack>
            <Typography variant="subtitle2" sx={{ mb: -1 }}>
              Shipment costs (USD)
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1.5 }}>
              {COST_FIELDS.map((f) => (
                <Box key={f.key}>
                  {field(f.key, f.label, {
                    ...numeric,
                    slotProps: { ...numeric.slotProps, input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } },
                  })}
                </Box>
              ))}
            </Box>
            {field('notes', 'Notes', { multiline: true, minRows: 2 })}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy} onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
