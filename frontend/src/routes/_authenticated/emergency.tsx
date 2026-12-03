import { createFileRoute } from "@tanstack/react-router";
import { EmergencyScreen } from "@/components/screens/EmergencyScreen";

export const Route = createFileRoute("/_authenticated/emergency")({
  component: EmergencyScreen,
});
