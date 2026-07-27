import React from 'react';
import { router } from 'expo-router';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { StatusPill } from '@/components/admin/AdminUI';

export default function Marketplace() {
  return (
    <AdminResourceScreen
      title="Marketplace moderation"
      subtitle="Search listings, inspect sellers and reports, and perform fully audited moderation."
      queryKey="admin-listings"
      queryFn={AdminApi.listings}
      filterDefinitions={[
        { key: 'category', label: 'Category', options: ['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Seeds', 'Livestock', 'Other'] },
        { key: 'seller', label: 'Seller', placeholder: 'Seller name' },
        { key: 'status', label: 'Status', options: ['active', 'inactive', 'rejected', 'deleted'] },
        { key: 'from', label: 'From', placeholder: 'YYYY-MM-DD' },
        { key: 'to', label: 'To', placeholder: 'YYYY-MM-DD' },
      ]}
      columns={[
        { key: 'title', label: 'Listing' },
        { key: 'seller_name', label: 'Seller' },
        { key: 'category', label: 'Category' },
        { key: 'price', label: 'Price', render: (row) => `PKR ${Number(row.price || 0).toLocaleString()}/${row.unit}` },
        { key: 'quantity', label: 'Stock' },
        { key: 'status', label: 'Status', render: (row) => <StatusPill value={row.deleted_at ? 'deleted' : row.status} /> },
        { key: 'report_count', label: 'Reports' },
        { key: 'created_at', label: 'Created', render: (row) => new Date(row.created_at).toLocaleDateString() },
      ]}
      actions={(row) => <ActionButton label="Review" onPress={() => router.push(`/(admin)/listings/${row.id}`)} />}
    />
  );
}
