import { AscendApp } from "@/components/AscendApp";
import { getSyncedState } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const state = await getSyncedState();
  return <AscendApp initialState={state} />;
}
