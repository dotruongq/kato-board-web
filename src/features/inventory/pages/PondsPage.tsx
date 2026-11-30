import AddIcon from '@mui/icons-material/Add'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { fetchDevices } from '../../pond/api'
import { createLocation, fetchLocations, updateLocation } from '../api'
import { InventoryTabs } from '../shared'
import type { LocationIn, LocationKind } from '../types'

const KIND_LABEL: Record<LocationKind, string> = { pond: 'Pond', tank: 'Tank', quarantine: 'Quarantine', other: 'Other' }

export default function PondsPage() {
  const locations = usePolling(fetchLocations, 5 * 60_000)
  const devices = usePolling(fetchDevices, 10 * 60_000)
  const [editing, setEditing] = useState<{ id: string | null; loc: LocationIn } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (!editing) return
    if (!editing.loc.name.trim()) return setError('Give it a name')
    try {
      const body = { ...editing.loc, name: editing.loc.name.trim(), device_id: editing.loc.device_id || null }
      await (editing.id ? updateLocation(editing.id, body) : createLocation(body))
      setEditing(null)
      setError(null)
      locations.refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const set = (patch: Partial<LocationIn>) => setEditing((e) => e && { ...e, loc: { ...e.loc, ...patch } })
  const deviceName = (id?: string | null) => devices.data?.devices.find((d) => d.device_id === id)?.device_name

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography variant="h4" sx={{ flex: 1, fontSize: { xs: 26, sm: 32 } }}>
          Inventory
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setEditing({ id: null, loc: { name: '', kind: 'pond', active: true } })}
          sx={{ borderRadius: 999 }}
        >
          Add pond / tank
        </Button>
      </Stack>
      <InventoryTabs />
      {locations.error && !locations.data && <Alert severity="error">{locations.error.message}</Alert>}
      {!locations.data && !locations.error && <Skeleton variant="rounded" height={120} />}
      {locations.data?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>No ponds or tanks yet</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Add where your fish live, so every koi shows where it is.
          </Typography>
        </Paper>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 1.5 }}>
        {locations.data?.map((l) => (
          <Paper key={l.id} variant="outlined" sx={{ p: 2, opacity: l.active ? 1 : 0.55 }}>
            <Stack direction="row" sx={{ alignItems: 'center' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 650 }} noWrap>
                  {l.name}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {KIND_LABEL[l.kind]}
                  {l.active ? '' : ' · not in use'}
                </Typography>
              </Box>
              <IconButton size="small" onClick={() => setEditing({ id: l.id, loc: { ...l } })} aria-label="Edit">
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Stack>
            <Typography sx={{ fontSize: 28, fontWeight: 650, mt: 1 }}>
              {l.fish_count}
              <Typography component="span" variant="body2" sx={{ color: 'text.secondary', ml: 0.75 }}>
                fish
              </Typography>
            </Typography>
            <Stack direction="row" sx={{ gap: 1, mt: 1 }}>
              <Button size="small" component={RouterLink} to={`/inventory?pond=${l.id}`}>
                See fish
              </Button>
              {l.device_id && (
                <Button size="small" component={RouterLink} to={`/pond/devices/${l.device_id}`}>
                  Water: {deviceName(l.device_id) ?? 'sensor'}
                </Button>
              )}
            </Stack>
          </Paper>
        ))}
      </Box>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
        <DialogTitle>{editing?.id ? 'Edit pond / tank' : 'Add pond / tank'}</DialogTitle>
        <DialogContent>
          {editing && (
            <Stack sx={{ gap: 2, pt: 1 }}>
              <TextField size="small" label="Name" autoFocus value={editing.loc.name} onChange={(e) => set({ name: e.target.value })} />
              <TextField select size="small" label="Type" value={editing.loc.kind} onChange={(e) => set({ kind: e.target.value as LocationKind })}>
                {Object.entries(KIND_LABEL).map(([k, v]) => (
                  <MenuItem key={k} value={k}>
                    {v}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Water sensor"
                value={editing.loc.device_id ?? ''}
                onChange={(e) => set({ device_id: e.target.value || null })}
                helperText="Links this pond to its pH / temperature readings"
              >
                <MenuItem value="">None</MenuItem>
                {devices.data?.devices.map((d) => (
                  <MenuItem key={d.device_id} value={d.device_id}>
                    {d.device_name}
                  </MenuItem>
                ))}
              </TextField>
              <FormControlLabel
                control={<Switch checked={editing.loc.active} onChange={(e) => set({ active: e.target.checked })} />}
                label="In use"
              />
              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
