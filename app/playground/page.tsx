import { Playground } from '../../components/playground';
import { fetchScreen } from '../../lib/bff-server';

export const metadata = { title: 'JSON playground' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  return <Playground initial={await fetchScreen('/')} />;
}
