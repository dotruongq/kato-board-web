import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined'
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined'
import WaterIcon from '@mui/icons-material/Water'
import { Suspense, lazy, type ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import PondDashboardPage from './pond/pages/PondDashboardPage'

// Chart pages pull in @mui/x-charts, so load them on demand.
const DeviceDetailPage = lazy(() => import('./pond/pages/DeviceDetailPage'))
const AlertsPage = lazy(() => import('./alerts/AlertsPage'))
const GuidePage = lazy(() => import('./guide/GuidePage'))
const InventoryPage = lazy(() => import('./inventory/pages/InventoryPage'))
const AddItemPage = lazy(() => import('./inventory/pages/AddItemPage'))
const ItemPage = lazy(() => import('./inventory/pages/ItemPage'))
const ImportsPage = lazy(() => import('./inventory/pages/ImportsPage'))
const PondsPage = lazy(() => import('./inventory/pages/PondsPage'))
const SalesPage = lazy(() => import('./sales/pages/SalesPage'))
const MembersPage = lazy(() => import('./sales/pages/MembersPage'))
const WishlistsPage = lazy(() => import('./sales/pages/WishlistsPage'))
const NewOrderPage = lazy(() => import('./sales/pages/NewOrderPage'))
const OrderPage = lazy(() => import('./sales/pages/OrderPage'))
const InquiriesPage = lazy(() => import('./sales/pages/InquiriesPage'))
const CustomersPage = lazy(() => import('./sales/pages/CustomersPage'))
const CustomerPage = lazy(() => import('./sales/pages/CustomerPage'))

export interface Feature {
  path: string
  label: string
  icon: ReactNode
  routes: RouteObject[]
}

// Add a new feature here: it gets a nav entry and its routes automatically.
export const FEATURES: Feature[] = [
  {
    path: '/pond',
    label: 'Pond monitoring',
    icon: <WaterIcon />,
    routes: [
      { path: 'pond', element: <PondDashboardPage /> },
      { path: 'pond/devices/:deviceId', element: <Suspense><DeviceDetailPage /></Suspense> },
    ],
  },
  {
    path: '/inventory',
    label: 'Inventory',
    icon: <Inventory2OutlinedIcon />,
    routes: [
      { path: 'inventory', element: <Suspense><InventoryPage /></Suspense> },
      { path: 'inventory/new', element: <Suspense><AddItemPage /></Suspense> },
      { path: 'inventory/items/:code', element: <Suspense><ItemPage /></Suspense> },
      { path: 'inventory/imports', element: <Suspense><ImportsPage /></Suspense> },
      { path: 'inventory/ponds', element: <Suspense><PondsPage /></Suspense> },
    ],
  },
  {
    path: '/sales',
    label: 'Sales',
    icon: <PointOfSaleOutlinedIcon />,
    routes: [
      { path: 'sales', element: <Suspense><SalesPage /></Suspense> },
      { path: 'sales/orders/new', element: <Suspense><NewOrderPage /></Suspense> },
      { path: 'sales/orders/:code', element: <Suspense><OrderPage /></Suspense> },
      { path: 'sales/inquiries', element: <Suspense><InquiriesPage /></Suspense> },
      { path: 'sales/customers', element: <Suspense><CustomersPage /></Suspense> },
      { path: 'sales/customers/:code', element: <Suspense><CustomerPage /></Suspense> },
      { path: 'sales/members', element: <Suspense><MembersPage /></Suspense> },
      { path: 'sales/wishlists', element: <Suspense><WishlistsPage /></Suspense> },
    ],
  },
  {
    path: '/alerts',
    label: 'Alerts',
    icon: <NotificationsActiveOutlinedIcon />,
    routes: [{ path: 'alerts', element: <Suspense><AlertsPage /></Suspense> }],
  },
  {
    path: '/guide',
    label: 'Pond care guide',
    icon: <MenuBookOutlinedIcon />,
    routes: [{ path: 'guide/:slug?', element: <Suspense><GuidePage /></Suspense> }],
  },
]
