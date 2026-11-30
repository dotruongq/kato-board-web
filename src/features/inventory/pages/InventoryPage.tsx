import AddIcon from '@mui/icons-material/Add'
import SearchIcon from '@mui/icons-material/Search'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useEffect, useMemo, useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { fetchItems, fetchLocations, fetchOverview } from '../api'
import { InventoryTabs, STATUSES, STATUS_LABEL, StatusChip, Thumb, coverPhoto, money } from '../shared'
import type { Item } from '../types'

const REFRESH_MS = 60_000

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'warning' }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.25, sm: 1.5 }, minWidth: 0, borderRadius: '14px' }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 650, fontSize: { xs: 17, sm: 20 }, color: tone === 'warning' ? 'warning.main' : undefined }} noWrap>
        {value}
      </Typography>
    </Paper>
  )
}

function ItemRow({ item }: { item: Item }) {
  const facts = [
    item.kind === 'tosai' ? `${item.quantity} of ${item.quantity_start} left` : null,
    item.size_cm ? `${item.size_cm} cm` : null,
    item.breeder,
    item.location_name,
  ].filter(Boolean)
  return (
    <Paper
      variant="outlined"
      component={RouterLink}
      to={`/inventory/items/${item.code}`}
      sx={{ display: 'flex', gap: 1.5, p: 1.25, color: 'inherit', textDecoration: 'none', '&:hover': { borderColor: 'primary.main' } }}
    >
      <Thumb photo={coverPhoto(item.photos)} size={60} />
      <Stack sx={{ minWidth: 0, flex: 1, gap: 0.25 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>
            {item.variety}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace', flexShrink: 0 }}>
            {item.code}
          </Typography>
        </Stack>
        <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
          {facts.join(' · ') || '—'}
        </Typography>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mt: 0.5, flexWrap: 'wrap' }}>
          <StatusChip status={item.status} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {item.price === null || item.price === undefined ? 'No price' : money(item.price, true)}
            {item.kind === 'tosai' && item.price != null ? ' each' : ''}
          </Typography>
          {item.cost && (
            <Typography
              variant="caption"
              sx={{ color: item.cost.below_cost ? 'warning.main' : 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.25 }}
            >
              {item.cost.below_cost && <WarningAmberRoundedIcon sx={{ fontSize: 14 }} />}
              cost {money(item.cost.each_usd, true)}
            </Typography>
          )}
        </Stack>
      </Stack>
    </Paper>
  )
}

export default function InventoryPage() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const show = params.get('show') ?? 'on_hand'
  const kind = params.get('kind') ?? ''
  const pond = params.get('pond') ?? ''
  const status = params.get('status') ?? ''
  const q = params.get('q') ?? ''
  const importId = params.get('import') ?? ''

  // Wait for typing to pause before searching.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (search !== q) setParams((p) => (search ? p.set('q', search) : p.delete('q'), p), { replace: true })
    }, 300)
    return () => window.clearTimeout(t)
  }, [search, q, setParams])

  const query = useMemo(() => {
    const r: Record<string, string> = {}
    if (status) r.status = status
    else if (show === 'on_hand') r.on_hand = 'true'
    if (kind) r.kind = kind
    if (pond) r.location_id = pond
    if (q) r.q = q
    if (importId) r.import_id = importId
    return r
  }, [show, kind, pond, status, q, importId])
  const key = JSON.stringify(query)

  const items = usePolling(() => fetchItems(query), REFRESH_MS, key)
  const overview = usePolling(fetchOverview, REFRESH_MS)
  const locations = usePolling(fetchLocations, 5 * REFRESH_MS)

  const set = (changes: Record<string, string>) =>
    setParams(
      (p) => {
        for (const [name, value] of Object.entries(changes)) {
          if (value) p.set(name, value)
          else p.delete(name)
        }
        return p
      },
      { replace: true },
    )

  const ov = overview.data
  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography variant="h4" sx={{ flex: 1, fontSize: { xs: 26, sm: 32 } }}>
          Inventory
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} component={RouterLink} to="/inventory/new" sx={{ borderRadius: 999 }}>
          Add fish
        </Button>
      </Stack>
      <InventoryTabs />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(auto-fit, minmax(140px, 1fr))' }, gap: 1, mb: 2 }}>
        {ov ? (
          <>
            <Stat label="On hand" value={`${ov.fish_on_hand}`} />
            <Stat label="Koi · tosai" value={`${ov.koi_on_hand} · ${ov.tosai_on_hand}`} />
            <Stat label="At cost" value={money(ov.stock_cost_usd, true)} />
            <Stat label="Asking" value={money(ov.stock_asking_usd, true)} />
            {ov.below_cost > 0 && <Stat label="Below cost" value={`${ov.below_cost}`} tone="warning" />}
            {ov.unpriced > 0 && <Stat label="No price" value={`${ov.unpriced}`} />}
          </>
        ) : (
          <Skeleton variant="rounded" height={66} sx={{ gridColumn: '1 / -1' }} />
        )}
      </Box>

      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 1, mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search code, variety, breeder"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flex: 1 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
        />
        <Stack direction="row" sx={{ gap: 1 }}>
          <TextField select size="small" label="Status" value={status} onChange={(e) => set({ status: e.target.value })} sx={{ minWidth: 130, flex: 1 }}>
            <MenuItem value="">Any</MenuItem>
            {STATUSES.map((s) => (
              <MenuItem key={s} value={s}>
                {STATUS_LABEL[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Pond" value={pond} onChange={(e) => set({ pond: e.target.value })} sx={{ minWidth: 130, flex: 1 }}>
            <MenuItem value="">All</MenuItem>
            {(locations.data ?? []).map((l) => (
              <MenuItem key={l.id} value={l.id}>
                {l.name}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Stack>
      <Stack direction="row" sx={{ gap: 1, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        {importId && <Chip label={`Import ${importId}`} onDelete={() => set({ import: '' })} />}
        <ToggleButtonGroup size="small" exclusive value={status ? 'all' : show} onChange={(_, v) => v && set({ status: '', show: v === 'on_hand' ? '' : v })}>
          <ToggleButton value="on_hand">On hand</ToggleButton>
          <ToggleButton value="all">Everything</ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup size="small" exclusive value={kind} onChange={(_, v) => v !== null && set({ kind: v })}>
          <ToggleButton value="">All</ToggleButton>
          <ToggleButton value="koi">Koi</ToggleButton>
          <ToggleButton value="tosai">Tosai lots</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {items.error && !items.data && <Alert severity="error">{items.error.message}</Alert>}
      {!items.data && !items.error && (
        <Stack sx={{ gap: 1 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={104} />
          ))}
        </Stack>
      )}
      {items.data && items.data.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>No fish here yet</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {q || status || pond || kind || importId ? 'Nothing matches these filters.' : 'Add an import, then add the koi and tosai that came in it.'}
          </Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1 }}>{items.data?.map((it) => <ItemRow key={it.id} item={it} />)}</Stack>
    </Box>
  )
}
