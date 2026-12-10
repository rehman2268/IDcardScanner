import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Header from '@/components/Header';

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  if (!cookieStore.get('cardscan_token')) redirect('/login');

  return (
    <>
      <Header />
      {children}
    </>
  );
}
