import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminApi } from '@/api/endpoints';
import { AdminResourceScreen, ActionButton } from '@/components/admin/AdminResourceScreen';
import { AdminButton, AdminField, AdminModal, ConfirmDialog, StatusPill } from '@/components/admin/AdminUI';
import { useTheme } from '@/theme/ThemeProvider';

const blank = { commodity: '', variety: '', province: '', district: '', city: '', market: '', minimum_price: '', maximum_price: '', average_price: '', unit: '100kg', price_date: new Date().toISOString().slice(0, 10), source_name: 'Manual entry', published: true };

export default function AMISPrices() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [entry, setEntry] = useState(null);
  const [pending, setPending] = useState(null);
  const create = useMutation({ mutationFn: (body) => AdminApi.createPrice(body), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-amis-prices'] }); setEntry(null); } });
  const update = useMutation({ mutationFn: ({ id, body }) => AdminApi.updatePrice(id, body), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-amis-prices'] }); setEntry(null); } });
  const remove = useMutation({ mutationFn: ({ id, reason }) => AdminApi.deletePrice(id, reason), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-amis-prices'] }); setPending(null); } });
  const sync = useMutation({ mutationFn: () => AdminApi.syncPrices('Manual admin synchronization'), onSuccess: (result) => { queryClient.invalidateQueries({ queryKey: ['admin-amis-prices'] }); Alert.alert('AMIS synchronized', `${result.data?.rows_upserted || 0} rows were updated from the live source.`); }, onError: (error) => Alert.alert('Synchronization failed', error.message) });
  const save = () => {
    const body = { ...entry };
    for (const key of ['minimum_price', 'maximum_price', 'average_price']) body[key] = body[key] === '' ? undefined : Number(body[key]);
    if (!body.commodity || body.minimum_price == null || body.maximum_price == null || body.minimum_price > body.maximum_price) return Alert.alert('Check values', 'Commodity, minimum price, maximum price, and a valid price range are required.');
    if (body.average_price == null) body.average_price = (body.minimum_price + body.maximum_price) / 2;
    if (body.id) update.mutate({ id: body.id, body }); else create.mutate(body);
  };
  return <>
  <AdminResourceScreen
    title="AMIS price administration"
    subtitle="Manual entry, live synchronization, reviewed records, publication state and full audit history."
    queryKey="admin-amis-prices"
    queryFn={AdminApi.prices}
    filterDefinitions={[{key:'source',label:'Source',options:['AMIS Pakistan live','Manual entry','CSV','XLSX','PDF','image']},{key:'published',label:'Published',options:[{label:'Published',value:'true'},{label:'Unpublished',value:'false'}]},{key:'from',label:'From',placeholder:'YYYY-MM-DD'},{key:'to',label:'To',placeholder:'YYYY-MM-DD'}]}
    toolbar={<><AdminButton compact label="Manual entry" icon="add-outline" onPress={() => setEntry({ ...blank })} /><AdminButton compact label="Sync AMIS" icon="sync-outline" onPress={() => sync.mutate()} disabled={sync.isPending} /><AdminButton compact label="Import wizard" icon="cloud-upload-outline" tone="secondary" onPress={() => router.push('/(admin)/market-prices/import')} /></>}
    columns={[{key:'commodity',label:'Commodity'},{key:'variety',label:'Variety'},{key:'province',label:'Province'},{key:'market',label:'Market'},{key:'minimum_price',label:'Minimum',render:(row)=>`PKR ${Number(row.minimum_price||0).toLocaleString()}`},{key:'maximum_price',label:'Maximum',render:(row)=>`PKR ${Number(row.maximum_price||0).toLocaleString()}`},{key:'average_price',label:'Average',render:(row)=>`PKR ${Number(row.average_price||0).toLocaleString()}`},{key:'unit',label:'Unit'},{key:'price_date',label:'Date',render:(row)=>new Date(row.price_date).toLocaleDateString()},{key:'published',label:'Published',render:(row)=><StatusPill value={row.published?'published':'unpublished'}/>}]}
    actions={(row, refresh) => <><ActionButton label="Edit" onPress={() => setEntry({ ...blank, ...row })} /><ActionButton label="Delete" tone="danger" onPress={() => setPending({ id: row.id, title: 'Delete AMIS record?', message: 'The price record will be soft-deleted and removed from public views.' })} /></>}
    />
    <AdminModal open={Boolean(entry)} title={entry?.id ? 'Edit AMIS price' : 'Manual AMIS price entry'} subtitle="Original values and normalized values are kept on the backend for traceability." onClose={() => setEntry(null)} footer={<><AdminButton label="Cancel" tone="ghost" onPress={() => setEntry(null)} /><AdminButton label={create.isPending || update.isPending ? 'Saving...' : 'Save price'} onPress={save} disabled={create.isPending || update.isPending} /></>}>
      {['commodity','variety','province','district','city','market','minimum_price','maximum_price','average_price','unit','price_date','source_name'].map((key) => <AdminField key={key} label={key.replaceAll('_',' ')} value={entry?.[key]} onChangeText={(value) => setEntry((current) => ({ ...current, [key]: value }))} placeholder={key === 'source_name' ? 'Manual entry' : key === 'unit' ? '100kg' : ''} keyboardType={['minimum_price','maximum_price','average_price'].includes(key) ? 'decimal-pad' : undefined} />)}
      <Text style={{ color: colors.text.secondary, fontSize: 12 }}>Prices cannot be negative; minimum cannot exceed maximum; missing average is calculated from the validated range.</Text>
    </AdminModal>
    <ConfirmDialog open={Boolean(pending)} title={pending?.title} message={pending?.message} confirmLabel="Delete record" tone="danger" busy={remove.isPending} onCancel={() => setPending(null)} onConfirm={(reason) => remove.mutateAsync({ id: pending.id, reason })} />
  </>;
}
