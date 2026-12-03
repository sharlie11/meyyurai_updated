import { createFileRoute } from "@tanstack/react-router";
import { RightsScreen } from "@/components/screens/RightsScreen";

export const Route = createFileRoute("/_authenticated/rights")({
  head: () => ({
    meta: [
      { title: "Rights & Welfare Schemes — Meyyurai" },
      {
        name: "description",
        content: "Search laws, punishments, BNS/IPC sections, state welfare schemes, subsidies and official government portals.",
      },
    ],
  }),
  component: RightsScreen,
});
