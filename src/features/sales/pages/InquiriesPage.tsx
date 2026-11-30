import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router-dom'
import { usePolling } from '../../../lib/usePolling'
import { money } from '../../inventory/shared'
import { fetchInquiries } from '../api'
import { CHANNEL_LABEL, INQUIRY_LABEL, SalesTabs, shortDate } from '../shared'
import type { Inquiry } from '../types'

/** Everyone still waiting on an answer, grouped by fish. */
export default function InquiriesPage() {
  const inquiries = usePolling(() => fetchInquiries({ open: 'true' }), 60_000)
  const groups = new Map<string, Inquiry[]>()
  for (const i of inquiries.data ?? []) groups.set(i.item_id, [...(groups.get(i.item_id) ?? []), i])

  return (
    <Box>
      <Typography variant="h4" sx={{ fontSize: { xs: 26, sm: 32 }, mb: 1 }}>
        Sales
      </Typography>
      <SalesTabs />
      {inquiries.error && !inquiries.data && <Alert severity="error">{inquiries.error.message}</Alert>}
      {!inquiries.data && !inquiries.error && <Skeleton variant="rounded" height={120} />}
      {inquiries.data?.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 600 }}>No open inquiries</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Add one from a koi's page when someone asks about it.
          </Typography>
        </Paper>
      )}
      <Stack sx={{ gap: 1.5 }}>
        {[...groups.entries()].map(([itemId, list]) => (
          <Paper key={itemId} variant="outlined" sx={{ p: 2 }}>
            <Stack
              direction="row"
              component={RouterLink}
              to={`/inventory/items/${itemId}`}
              sx={{ alignItems: 'baseline', gap: 1, color: 'inherit', textDecoration: 'none', mb: 1 }}
            >
              <Typography sx={{ fontWeight: 650 }}>{list[0].item_variety}</Typography>
              <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                {itemId}
              </Typography>
              <Typography variant="caption" sx={{ ml: 'auto', color: 'primary.main' }}>
                {list.length} waiting
              </Typography>
            </Stack>
            {[...list]
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
              .map((i) => (
                <Stack key={i.id} direction="row" sx={{ alignItems: 'center', gap: 1, py: 0.4 }}>
                  <Typography
                    variant="body2"
                    component={RouterLink}
                    to={`/sales/customers/${i.customer_id}`}
                    sx={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}
                  >
                    {i.customer_name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', flex: 1, minWidth: 0 }} noWrap>
                    {CHANNEL_LABEL[i.channel]} · {shortDate(i.created_at)}
                    {i.offer_usd ? ` · offered ${money(i.offer_usd, true)}` : ''}
                  </Typography>
                  <Chip size="small" variant="outlined" label={INQUIRY_LABEL[i.status]} />
                </Stack>
              ))}
          </Paper>
        ))}
      </Stack>
    </Box>
  )
}
