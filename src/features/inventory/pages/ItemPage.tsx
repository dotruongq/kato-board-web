import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CloseIcon from '@mui/icons-material/Close'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { apiUrl } from '../../../lib/api'
import {
  changeStatus,
  deletePhoto,
  fetchImports,
  fetchItem,
  fetchLocations,
  lotChange,
  pickFromLot,
  updateItem,
  uploadPhoto,
} from '../api'
import { ItemSalesCard } from '../../sales/ItemSalesCard'
import { ShopifyCard } from '../../shopify/ShopifyCard'
import { ItemForm, draftFrom, draftProblem, toItemIn, type ItemDraft } from '../ItemForm'
import { STATUSES, STATUS_LABEL, StatusChip, Thumb, coverPhoto, money, num, shrinkPhoto } from '../shared'
import type { ImportSummary, ItemDetail, ItemIn, Location, Photo, PhotoStage, Status } from '../types'

const STAGES: { value: PhotoStage; label: string }[] = [
  { value: 'arrival', label: 'Arrival' },
  { value: 'listing', label: 'Listing' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipping', label: 'At USPS' },
  { value: 'other', label: 'Other' },
]

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1.5, minHeight: 32 }}>
        <Typography variant="h6" sx={{ flex: 1, fontSize: 17 }}>
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Paper>
  )
}

function Row({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ py: 0.6, gap: 2 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary', flex: 1 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: strong ? 650 : 500, textAlign: 'right' }}>
        {children}
      </Typography>
    </Stack>
  )
}

function Photos({ item, onChanged, notify }: { item: ItemDetail; onChanged: () => void; notify: (m: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [stage, setStage] = useState<PhotoStage>(item.photos.length ? 'listing' : 'arrival')
  const [uploading, setUploading] = useState(0)
  const [open, setOpen] = useState<Photo | null>(null)

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(files.length)
    let failed = 0
    for (const f of Array.from(files)) {
      try {
        await uploadPhoto(item.code, await shrinkPhoto(f), stage)
      } catch {
        failed++
      }
      setUploading((n) => n - 1)
    }
    if (input.current) input.current.value = ''
    if (failed) notify(`${failed} photo${failed > 1 ? 's' : ''} didn't upload`)
    onChanged()
  }

  const remove = async (p: Photo) => {
    setOpen(null)
    await deletePhoto(item.code, p.id).catch(() => notify("Couldn't remove that photo"))
    onChanged()
  }

  return (
    <Card
      title="Photos"
      action={
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <TextField select size="small" value={stage} onChange={(e) => setStage(e.target.value as PhotoStage)} sx={{ width: 120 }}>
            {STAGES.map((s) => (
              <MenuItem key={s.value} value={s.value}>
                {s.label}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            size="small"
            startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <AddAPhotoOutlinedIcon />}
            disabled={uploading > 0}
            onClick={() => input.current?.click()}
            sx={{ borderRadius: 999 }}
          >
            {uploading ? `${uploading} left` : 'Add'}
          </Button>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        </Stack>
      }
    >
      {item.photos.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          No photos yet. Pick the stage, then add from the camera or your library.
        </Typography>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 1 }}>
          {[...item.photos].reverse().map((p) => (
            <Box key={p.id} onClick={() => setOpen(p)} sx={{ cursor: 'pointer', position: 'relative' }}>
              <Box
                component="img"
                src={apiUrl(p.url)}
                alt=""
                loading="lazy"
                sx={{ width: 1, aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: '12px', display: 'block', bgcolor: 'action.hover' }}
              />
              <Typography
                variant="caption"
                sx={{ position: 'absolute', left: 6, bottom: 6, px: 0.75, borderRadius: 1, bgcolor: 'rgba(0,0,0,.55)', color: '#fff' }}
              >
                {STAGES.find((s) => s.value === p.stage)?.label}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
      <Dialog open={open !== null} onClose={() => setOpen(null)} maxWidth="md" fullWidth>
        {open && (
          <>
            <Box component="img" src={apiUrl(open.url)} alt="" sx={{ width: 1, maxHeight: '75vh', objectFit: 'contain', bgcolor: '#000' }} />
            <DialogActions>
              <Typography variant="body2" sx={{ color: 'text.secondary', flex: 1, pl: 1 }}>
                {STAGES.find((s) => s.value === open.stage)?.label} · {new Date(open.taken_at).toLocaleString()}
              </Typography>
              <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={() => remove(open)}>
                Remove
              </Button>
              <IconButton onClick={() => setOpen(null)} aria-label="Close">
                <CloseIcon />
              </IconButton>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Card>
  )
}

function LotActions({ item, onChanged, notify }: { item: ItemDetail; onChanged: () => void; notify: (m: string) => void }) {
  const [mode, setMode] = useState<'pick' | 'loss' | null>(null)
  const [size, setSize] = useState('')
  const [price, setPrice] = useState('')
  const [count, setCount] = useState('1')
  const [reason, setReason] = useState<'died' | 'culled' | 'count_fix'>('died')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      if (mode === 'pick') {
        const koi = await pickFromLot(item.code, { size_cm: num(size), price: num(price) })
        notify(`Picked out as ${koi.code}`)
      } else {
        await lotChange(item.code, num(count) ?? 1, reason)
      }
      setMode(null)
      setSize('')
      setPrice('')
      setCount('1')
      onChanged()
    } catch (e) {
      notify((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title={`Tosai lot · ${item.quantity} of ${item.quantity_start} left`}>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        <Button variant="outlined" disabled={item.quantity < 1} onClick={() => setMode('pick')} sx={{ borderRadius: 999 }}>
          Pick one out to sell
        </Button>
        <Button variant="outlined" color="warning" disabled={item.quantity < 1} onClick={() => setMode('loss')} sx={{ borderRadius: 999 }}>
          Record losses
        </Button>
      </Stack>
      {item.children.length > 0 && (
        <Stack sx={{ mt: 2, gap: 1 }}>
          <Typography variant="subtitle2">Picked out</Typography>
          {item.children.map((c) => (
            <Stack
              key={c.id}
              component={RouterLink}
              to={`/inventory/items/${c.code}`}
              direction="row"
              sx={{ gap: 1.5, alignItems: 'center', color: 'inherit', textDecoration: 'none' }}
            >
              <Thumb photo={coverPhoto(c.photos)} size={36} />
              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                {c.code}
              </Typography>
              <Typography variant="body2" sx={{ flex: 1, color: 'text.secondary' }} noWrap>
                {c.size_cm ? `${c.size_cm} cm` : ''} {c.price != null ? `· ${money(c.price, true)}` : ''}
              </Typography>
              <StatusChip status={c.status} />
            </Stack>
          ))}
        </Stack>
      )}
      <Dialog open={mode !== null} onClose={() => setMode(null)} fullWidth maxWidth="xs">
        <DialogTitle>{mode === 'pick' ? 'Pick one out' : 'Record losses'}</DialogTitle>
        <DialogContent>
          {mode === 'pick' ? (
            <Stack sx={{ gap: 2, pt: 1 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Makes its own record (new K code) so you can photograph, price and sell it. It costs{' '}
                {money(item.cost?.each_usd)} like the rest of the lot.
              </Typography>
              <TextField size="small" label="Size (cm)" type="number" value={size} onChange={(e) => setSize(e.target.value)} />
              <TextField
                size="small"
                label="Price ($)"
                type="number"
                value={price}
                placeholder={item.price != null ? String(item.price) : ''}
                helperText={item.price != null ? `Empty = lot price ${money(item.price, true)}` : undefined}
                onChange={(e) => setPrice(e.target.value)}
              />
            </Stack>
          ) : (
            <Stack sx={{ gap: 2, pt: 1 }}>
              <TextField size="small" label="How many" type="number" value={count} onChange={(e) => setCount(e.target.value)} />
              <TextField select size="small" label="Why" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
                <MenuItem value="died">Died</MenuItem>
                <MenuItem value="culled">Culled</MenuItem>
                <MenuItem value="count_fix">Miscounted (not a loss)</MenuItem>
              </TextField>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMode(null)}>Cancel</Button>
          <Button variant="contained" disabled={busy} onClick={submit}>
            {mode === 'pick' ? 'Pick out' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

/** Only the fields that changed, so the timeline says what was actually edited. */
function diff(before: ItemIn, after: ItemIn): Partial<ItemIn> {
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(after) as (keyof ItemIn)[]) {
    if (k === 'kind' || k === 'quantity_start' || k === 'tags') continue
    if ((before[k] ?? null) !== (after[k] ?? null)) out[k] = after[k]
  }
  return out as Partial<ItemIn>
}

export default function ItemPage() {
  const { code = '' } = useParams()
  const [item, setItem] = useState<ItemDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [editing, setEditing] = useState<ItemDraft | null>(null)
  const [imports, setImports] = useState<ImportSummary[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    fetchItem(code)
      .then((i) => (setItem(i), setError(null)))
      .catch((e: Error) => setError(e.message))
  }, [code])

  useEffect(() => {
    load()
    fetchLocations().then(setLocations).catch(() => {})
    fetchImports().then(setImports).catch(() => {})
  }, [load])

  const run = async (p: Promise<ItemDetail>, message?: string) => {
    try {
      setItem(await p)
      if (message) setToast(message)
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const saveEdit = async () => {
    if (!item || !editing) return
    const problem = draftProblem(editing)
    if (problem) return setToast(problem)
    setSaving(true)
    const patch = diff(item, toItemIn(editing))
    await run(Object.keys(patch).length ? updateItem(item.code, patch) : Promise.resolve(item), 'Saved')
    setSaving(false)
    setEditing(null)
  }

  if (error && !item) return <Alert severity="error">{error}</Alert>
  if (!item) return <Skeleton variant="rounded" height={420} />

  const c = item.cost
  const margin = c && item.price != null ? item.price - c.each_usd : null
  const tosai = item.kind === 'tosai'

  return (
    <Box sx={{ maxWidth: 760 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
        <IconButton component={RouterLink} to="/inventory" aria-label="Back to inventory">
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h4" sx={{ fontSize: { xs: 24, sm: 30 } }} noWrap>
            {item.variety}
          </Typography>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
            <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
              {item.code}
            </Typography>
            {item.parent_id && (
              <Typography variant="body2" component={RouterLink} to={`/inventory/items/${item.parent_id}`} sx={{ color: 'primary.main' }}>
                from {item.parent_id}
              </Typography>
            )}
          </Stack>
        </Box>
        <Button startIcon={<EditOutlinedIcon />} onClick={() => setEditing(draftFrom(item))} sx={{ borderRadius: 999 }}>
          Edit
        </Button>
      </Stack>

      <Stack sx={{ gap: 2 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <StatusChip status={item.status} size="medium" />
            <TextField
              select
              size="small"
              label="Change status"
              value=""
              onChange={(e) => run(changeStatus(item.code, e.target.value as Status), `Now ${STATUS_LABEL[e.target.value as Status]}`)}
              sx={{ minWidth: 170 }}
            >
              {STATUSES.filter((s) => s !== item.status).map((s) => (
                <MenuItem key={s} value={s}>
                  {STATUS_LABEL[s]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Pond / tank"
              value={item.location_id ?? ''}
              onChange={(e) => run(updateItem(item.code, { location_id: e.target.value || null }), 'Moved')}
              sx={{ minWidth: 170, flex: 1 }}
            >
              <MenuItem value="">Not set</MenuItem>
              {locations.map((l) => (
                <MenuItem key={l.id} value={l.id}>
                  {l.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </Paper>

        <Photos item={item} onChanged={load} notify={setToast} />

        <ItemSalesCard item={item} onChanged={load} notify={setToast} />

        <ShopifyCard item={item} onChanged={load} notify={setToast} />

        <Card title="Price and cost">
          <Row label={tosai ? 'Asking, each' : 'Asking'} strong>
            {item.price == null ? 'Not priced' : money(item.price)}
          </Row>
          <Row label="Member price">{money(item.member_price)}</Row>
          <Divider sx={{ my: 1 }} />
          {c ? (
            <>
              <Row label={tosai ? 'Bought (whole lot)' : 'Bought'}>{money(c.purchase_usd)}</Row>
              <Row label="Share of import freight & fees">{money(c.share_usd)}</Row>
              <Row label={tosai ? 'Landed cost, each' : 'Landed cost'} strong>
                {money(c.each_usd)}
              </Row>
              {margin !== null && (
                <Row label="Profit at asking price" strong>
                  <Box component="span" sx={{ color: margin < 0 ? 'warning.main' : 'success.main' }}>
                    {money(margin)}
                    {item.price ? ` (${Math.round((margin / item.price) * 100)}%)` : ''}
                  </Box>
                </Row>
              )}
              {c.below_cost && (
                <Alert severity="warning" icon={<WarningAmberRoundedIcon />} sx={{ mt: 1 }}>
                  Priced below what it cost. Selling at this price loses {money(-(margin ?? 0))}
                  {tosai ? ' per fish' : ''}.
                </Alert>
              )}
            </>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No cost worked out yet.
            </Typography>
          )}
        </Card>

        {tosai && <LotActions item={item} onChanged={load} notify={setToast} />}

        <Card title="Details">
          <Row label="Breeder">{item.breeder || '—'}</Row>
          <Row label="Size">{item.size_cm ? `${item.size_cm} cm` : '—'}</Row>
          {!tosai && <Row label="Sex">{item.sex === 'unknown' ? '—' : item.sex}</Row>}
          {item.born_year && <Row label="Born">{item.born_year}</Row>}
          <Row label="Import">
            {item.import_code ? (
              <Box component={RouterLink} to={`/inventory/imports#${item.import_code}`} sx={{ color: 'primary.main' }}>
                {item.import_code}
              </Box>
            ) : (
              'None'
            )}
          </Row>
          <Row label="Added">{new Date(item.created_at).toLocaleDateString()}</Row>
          {item.notes && (
            <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
              {item.notes}
            </Typography>
          )}
        </Card>

        <Card title="History">
          <Stack sx={{ gap: 1 }}>
            {item.events.map((e, i) => (
              <Stack key={i} direction="row" sx={{ gap: 1.5 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', width: 104, flexShrink: 0, pt: 0.25, whiteSpace: 'nowrap' }}>
                  {new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </Typography>
                <Typography variant="body2">{e.text}</Typography>
              </Stack>
            ))}
          </Stack>
        </Card>
      </Stack>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit {item.code}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            {editing && <ItemForm draft={editing} onChange={setEditing} imports={imports} locations={locations} editing fromLot={item.parent_id} />}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" disabled={saving} onClick={saveEdit}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={toast !== null} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
    </Box>
  )
}
