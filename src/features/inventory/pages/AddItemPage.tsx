import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom'
import { createItem, fetchImports, fetchLocations } from '../api'
import { ItemForm, draftProblem, emptyDraft, toItemIn, type ItemDraft } from '../ItemForm'
import type { ImportSummary, Location } from '../types'

// Remember the last import and pond, so adding a whole shipment is quick.
const LAST = 'inventory:last-add'

function lastChoice(): Partial<ItemDraft> {
  try {
    return JSON.parse(localStorage.getItem(LAST) ?? '{}')
  } catch {
    return {}
  }
}

export default function AddItemPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [draft, setDraft] = useState<ItemDraft>(() =>
    emptyDraft({ ...lastChoice(), ...(params.get('import') ? { import_id: params.get('import')! } : {}) }),
  )
  const [imports, setImports] = useState<ImportSummary[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchImports().then(setImports).catch((e: Error) => setError(e.message))
    fetchLocations().then(setLocations).catch((e: Error) => setError(e.message))
  }, [])

  const save = async (another: boolean) => {
    const problem = draftProblem(draft)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const item = await createItem(toItemIn(draft))
      try {
        localStorage.setItem(LAST, JSON.stringify({ import_id: draft.import_id, location_id: draft.location_id, breeder: draft.breeder }))
      } catch {
        /* private mode: fine */
      }
      if (another) {
        setDraft(emptyDraft({ kind: draft.kind, import_id: draft.import_id, location_id: draft.location_id, breeder: draft.breeder }))
        setError(null)
        window.scrollTo({ top: 0 })
      } else navigate(`/inventory/items/${item.code}`, { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 640 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
        <IconButton component={RouterLink} to="/inventory" aria-label="Back to inventory">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontSize: { xs: 26, sm: 32 } }}>
          Add fish
        </Typography>
      </Stack>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        <ItemForm draft={draft} onChange={setDraft} imports={imports} locations={locations} />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} sx={{ gap: 1, mt: 3, justifyContent: 'flex-end' }}>
          <Button disabled={busy} onClick={() => save(true)} sx={{ borderRadius: 999 }}>
            Save and add another
          </Button>
          <Button variant="contained" disabled={busy} onClick={() => save(false)} sx={{ borderRadius: 999 }}>
            Save, then add photos
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}
