import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { money } from '../../inventory/shared'
import { addCustomerPayment, fetchCustomer, updateCustomer } from '../api'
import { formatPhone, CHANNEL_LABEL, CustomerFields, INQUIRY_LABEL, LANGUAGE_LABEL, cleanCustomer, shortDate } from '../shared'
import type { CustomerDetail, CustomerIn } from '../types'
import { OrderRow } from './SalesPage'

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Typography variant="h6" sx={{ fontSize: 17, mb: 1.25 }}>
        {title}
      </Typography>
      {children}
    </Paper>
  )
}

export default function CustomerPage() {
  const { code = '' } = useParams()
  const [c, setC] = useState<CustomerDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<CustomerIn | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(() => {
    fetchCustomer(code).then(setC).catch((e: Error) => setError(e.message))
  }, [code])
  useEffect(load, [load])

  if (error && !c) return <Alert severity="error">{error}</Alert>
  if (!c) return <Skeleton variant="rounded" height={360} />

  const save = async () => {
    if (!editing) return
    try {
      setC(await updateCustomer(c.code, cleanCustomer(editing)))
      setEditing(null)
      setEditError(null)
    } catch (e) {
      setEditError((e as Error).message)
    }
  }
  const refundDeposit = async () => {
    await addCustomerPayment(c.code, { amount_usd: c.unapplied_deposits_usd, method: 'zelle', kind: 'refund', note: 'Deposit returned' })
    setToast('Refund recorded')
    load()
  }

  const contact = [
    c.phone && { label: formatPhone(c.phone), href: `tel:${c.phone}` },
    c.phone && { label: 'Text', href: `sms:${c.phone}` },
    c.email && { label: c.email, href: `mailto:${c.email}` },
    c.handles.telegram && { label: `Telegram ${c.handles.telegram}`, href: `https://t.me/${c.handles.telegram.replace(/^@/, '')}` },
  ].filter(Boolean) as { label: string; href: string }[]

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
        <IconButton component={RouterLink} to="/sales/customers" aria-label="Back to customers">
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h4" sx={{ fontSize: { xs: 24, sm: 30 } }} noWrap>
            {c.name}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {c.code} · {LANGUAGE_LABEL[c.language]}
            {c.city ? ` · ${c.city}` : ''}
          </Typography>
        </Box>
        <Button startIcon={<EditOutlinedIcon />} onClick={() => setEditing({ ...c })} sx={{ borderRadius: 999 }}>
          Edit
        </Button>
      </Stack>

      <Stack sx={{ gap: 2 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            {c.tags.map((t) => (
              <Chip key={t} label={t} color="primary" size="small" />
            ))}
            {contact.map((x) => (
              <Chip key={x.href} label={x.label} component="a" href={x.href} target={x.href.startsWith('http') ? '_blank' : undefined} clickable size="small" variant="outlined" />
            ))}
          </Stack>
          <Stack direction="row" sx={{ gap: 3, mt: 1.5 }}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Orders
              </Typography>
              <Typography sx={{ fontWeight: 650 }}>{c.order_count}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Spent
              </Typography>
              <Typography sx={{ fontWeight: 650 }}>{money(c.spent_usd, true)}</Typography>
            </Box>
            {c.unapplied_deposits_usd !== 0 && (
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Deposit on account
                </Typography>
                <Typography sx={{ fontWeight: 650, color: 'warning.main' }}>{money(c.unapplied_deposits_usd)}</Typography>
              </Box>
            )}
          </Stack>
          {c.unapplied_deposits_usd > 0 && (
            <Button size="small" onClick={refundDeposit} sx={{ mt: 1 }}>
              Record deposit refunded
            </Button>
          )}
          {c.notes && (
            <Typography variant="body2" sx={{ mt: 1.5, whiteSpace: 'pre-wrap' }}>
              {c.notes}
            </Typography>
          )}
        </Paper>

        {c.holds.length > 0 && (
          <Card title="Holding for them">
            {c.holds.map((h) => (
              <Stack key={h.item_id} component={RouterLink} to={`/inventory/items/${h.item_id}`} direction="row" sx={{ gap: 1, py: 0.4, color: 'inherit', textDecoration: 'none' }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {h.variety}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', flex: 1 }}>
                  {h.item_id}
                  {h.until ? ` · until ${h.until}` : ''}
                </Typography>
                <Typography variant="body2">{h.deposit_usd ? `${money(h.deposit_usd, true)} deposit` : ''}</Typography>
              </Stack>
            ))}
          </Card>
        )}

        <Card title="Orders">
          {c.orders.length === 0 ? (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No orders yet.
            </Typography>
          ) : (
            <Stack sx={{ gap: 1 }}>{c.orders.map((o) => <OrderRow key={o.id} order={o} />)}</Stack>
          )}
        </Card>

        <Card title="Asked about">
          {c.inquiries.length === 0 ? (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Nothing yet.
            </Typography>
          ) : (
            c.inquiries.map((i) => (
              <Stack key={i.id} component={RouterLink} to={`/inventory/items/${i.item_id}`} direction="row" sx={{ gap: 1, py: 0.5, alignItems: 'center', color: 'inherit', textDecoration: 'none' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {i.item_variety} <span style={{ opacity: 0.6, fontWeight: 400 }}>{i.item_id}</span>
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {CHANNEL_LABEL[i.channel]} · {shortDate(i.created_at)}
                    {i.offer_usd ? ` · offered ${money(i.offer_usd, true)}` : ''}
                  </Typography>
                </Box>
                <Chip size="small" variant="outlined" label={INQUIRY_LABEL[i.status]} />
              </Stack>
            ))
          )}
        </Card>
      </Stack>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit {c.name}</DialogTitle>
        <DialogContent>
          <Stack sx={{ pt: 1, gap: 2 }}>
            {editing && <CustomerFields value={editing} onChange={setEditing} />}
            {editError && <Alert severity="error">{editError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={toast !== null} autoHideDuration={3000} onClose={() => setToast(null)} message={toast} />
    </Box>
  )
}
