import { createFileRoute } from "@tanstack/react-router";
import { CategoryDetailContent } from "@/components/screens/CategoryDetailContent";
import { LawDetailContent } from "@/components/LawDetailContent";
import { getIndianLawById } from "@/lib/data/legal-statutes";

export const Route = createFileRoute("/_authenticated/legal/$id")({
  component: LegalDetailScreen,
});

function LegalDetailScreen() {
  const { id } = Route.useParams();

  // If the id matches a specific Indian Law Statute ID, render LawDetailContent
  const statute = getIndianLawById(id);
  if (statute) {
    return <LawDetailContent lawId={id} />;
  }

  // Otherwise fallback to category detail (e.g. consumer, women, labor)
  return <CategoryDetailContent categorySlug={id} />;
}
