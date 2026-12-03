// src/routes/_authenticated/laws.$id.tsx
import { createFileRoute } from "@tanstack/react-router";
import { LawDetailContent } from "@/components/LawDetailContent";
import { getIndianLawById } from "@/lib/data/legal-statutes";

export const Route = createFileRoute("/_authenticated/laws/$id")({
  head: ({ params }) => {
    const law = getIndianLawById(params.id);
    return {
      meta: [
        { title: `${law ? law.title : "Law Detail"} — Meyyurai Legal Knowledge` },
        {
          name: "description",
          content: law ? law.summary : "Detailed explanation of Indian statutory law, applicability, and application procedures.",
        },
      ],
    };
  },
  component: LawDetailScreen,
});

function LawDetailScreen() {
  const { id } = Route.useParams();
  return <LawDetailContent lawId={id} />;
}

