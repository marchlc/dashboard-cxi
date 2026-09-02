import TowerApp from "@/components/tower/tower-app";
import { getTowerData } from "@/server/dal";
import { requireStaffSession } from "@/server/session";

export default async function TowerPage() {
  await requireStaffSession();
  const { orders, technicians, dealershipName } = await getTowerData();
  return (
    <TowerApp initialOrders={orders} technicians={technicians} dealershipName={dealershipName} />
  );
}
