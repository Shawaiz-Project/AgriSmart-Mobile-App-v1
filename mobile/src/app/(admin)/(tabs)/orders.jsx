import React from 'react';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';

export default function Orders() {
  return <AdminResourceScreen
    title="Orders management"
    subtitle="Search buyers, sellers, order numbers and listings; inspect the complete inventory and status lifecycle."
    queryKey="admin-orders"
    queryFn={AdminApi.orders}
    filterDefinitions={[
      { key: 'status', label: 'Status', options: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'rejected', 'cancelled'] },
      { key: 'from', label: 'From', placeholder: 'YYYY-MM-DD' },
      { key: 'to', label: 'To', placeholder: 'YYYY-MM-DD' },
    ]}
    columns={[
      { key: 'order_number', label: 'Order' },
      { key: 'listing_title', label: 'Listing' },
      { key: 'buyer_name', label: 'Buyer' },
      { key: 'seller_name', label: 'Seller' },
      { key: 'total', label: 'Total', render: (row) => `PKR ${Number(row.total || 0).toLocaleString()}` },
      { key: 'status', label: 'Status', render: (row) => <StatusPill value={row.status} /> },
      { key: 'created_at', label: 'Created', render: (row) => new Date(row.created_at).toLocaleString() },
    ]}
    actions={(row) => <ActionButton label="Open detail" onPress={() => router.push(`/(admin)/orders/${row.id}`)} />}
  />;
}
