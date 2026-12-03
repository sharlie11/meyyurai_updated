import { createFileRoute } from "@tanstack/react-router";
import { AiScreen } from "@/components/screens/AiScreen";

export const Route = createFileRoute("/_authenticated/ai")({
  head: () => ({
    meta: [
      { title: "Meyyurai AI — Legal Guidance" },
      {
        name: "description",
        content: "Describe your situation and get clear next steps, rights, and official laws.",
      },
    ],
  }),
  component: AiScreen,
});
