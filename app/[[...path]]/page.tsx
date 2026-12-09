import { ScreenPage } from '../../components/screen-page';
import { screenPath } from '../../lib/bff';
import { fetchScreen } from '../../lib/bff-server';

/** Every page of the app. The BFF decides which pages exist and what is on them. */
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const path = `/${((await params).path ?? []).join('/')}`;
  const screen = await fetchScreen(path);
  return <ScreenPage key={path} initial={screen} source={`GET /screens/${screenPath(path)}`} />;
}
