import { Campaign } from "@/components/sim/campaign/campaign";
import { testsPorRA } from "@/lib/practica/catalog";

export const metadata = { title: "Business Simulator · Campaña · SmarTrade" };

/** Campaña por niveles (motor nuevo, 23/11/2026; docs/simulador-campana.md). */
export default function CampaignPage() {
  // Integración con los tests (29/11/2026): la Campaña enlaza cada competencia con el test que la practica.
  return <Campaign raTests={testsPorRA()} />;
}
