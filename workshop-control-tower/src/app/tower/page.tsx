import TowerApp from "@/components/tower/tower-app";
import { getTowerData } from "@/server/dal";
import { requireEmployeeSession } from "@/server/session";

export default async function TowerPage() {
  await requireEmployeeSession();
  const { orders, technicians } = await getTowerData();
  return <TowerApp initialOrders={orders} technicians={technicians} />;
}
