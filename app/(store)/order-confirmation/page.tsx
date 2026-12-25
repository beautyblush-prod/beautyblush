import OrderConfirmation from '@/components/store/OrderConfirmation';

export default async function Page({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  return <OrderConfirmation orderNumber={order ?? ''} />;
}
