import AddIcon from '@mui/icons-material/Add'
import SearchIcon from '@mui/icons-material/Search'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { money } from '../../inventory/shared'
import { createCustomer, fetchCustomers } from '../api'
import { CustomerFields, LANGUAGE_LABEL, formatPhone, SalesTabs, cleanCustomer, emptyCustomer } from '../shared'
import type { Customer, CustomerIn } from '../types'

export default function CustomersPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [list, setList] = useState<Customer[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<CustomerIn | null>(null)
  const [addError, setAddError] = useState<string | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      fetchCustomers(search || undefined)
        .then((l) => (setList(l), setError(null)))
        .catch((e: Error) => setError(e.message))
    }, 250)
    return () => window.clearTimeout(t)
  }, [search])

  const save = async () => {
    if (!adding?.name.trim()) return setAddError('Enter a name')
    try {
      const c = await createCustomer(cleanCustomer(adding))
      navigate(`/sales/customers/${c.code}`)
    } catch (e) {
      setAddError((e as Error).message)
    }
  }

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography variant="h4" sx={{ flex: 1, fontSize: { xs: 26, sm: 32 } }}>
          Sales
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAdding(emptyCustomer())} sx={{ borderRadius: 999 }}>
          Customer
        </Button>
      </Stack>
      <SalesTabs />
      <TextField
        size="small"
        fullWidth
        placeholder="Name, phone, email or @handle"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2 }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
      />
      {error && <Alert severity="error">{error}</Alert>}
      {!list && !error && <Skeleton variant="rounded" height={90} />}
      {list?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>{search ? 'No match' : 'No customers yet'}</Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1 }}>
        {list?.map((c) => (
          <Paper
            key={c.id}
            variant="outlined"
            component={RouterLink}
            to={`/sales/customers/${c.code}`}
            sx={{ p: 1.5, color: 'inherit', textDecoration: 'none', '&:hover': { borderColor: 'primary.main' } }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
              <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
                {c.name}
              </Typography>
              {c.tags.map((t) => (
                <Chip key={t} size="small" label={t} color="primary" variant="outlined" />
              ))}
            </Stack>
            <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
              {[formatPhone(c.phone), c.handles.telegram, c.city, LANGUAGE_LABEL[c.language]].filter(Boolean).join(' · ')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {c.order_count} order{c.order_count === 1 ? '' : 's'} · {money(c.spent_usd, true)}
              {c.open_inquiries ? ` · ${c.open_inquiries} open inquir${c.open_inquiries === 1 ? 'y' : 'ies'}` : ''}
            </Typography>
          </Paper>
        ))}
      </Stack>

      <Dialog open={adding !== null} onClose={() => setAdding(null)} fullWidth maxWidth="sm">
        <DialogTitle>New customer</DialogTitle>
        <DialogContent>
          <Stack sx={{ pt: 1, gap: 2 }}>
            {adding && <CustomerFields value={adding} onChange={setAdding} />}
            {addError && <Alert severity="error">{addError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdding(null)}>Cancel</Button>
          <Button variant="contained" onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
