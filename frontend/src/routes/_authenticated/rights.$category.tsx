import { createFileRoute, notFound } from "@tanstack/react-router";
import { rightsCategories } from "@/lib/data/rights-categories";
import { normalizeUiCategorySlug } from "@/lib/data/constitution-data";
import { CategoryDetailContent } from "@/components/screens/CategoryDetailContent";

export const Route = createFileRoute("/_authenticated/rights/$category")({
  head: ({ params }) => {
    const normalized = normalizeUiCategorySlug(params.category);
    const cat = rightsCategories.find((c) => c.slug === normalized);
    return {
      meta: [
        { title: `${cat?.label ?? "Rights"} — Meyyurai` },
        {
          name: "description",
          content: `Understand ${cat?.label.toLowerCase() ?? "your rights"}, welfare schemes, subsidies, laws, and location-aware complaint authorities.`,
        },
      ],
    };
  },
  loader: ({ params }) => {
    const normalized = normalizeUiCategorySlug(params.category);
    const cat = rightsCategories.find((c) => c.slug === normalized);
    if (!cat) throw notFound();
    return { cat };
  },
  component: CategoryDetail,
  notFoundComponent: () => (
    <div className="p-8 text-center text-muted-foreground">Topic not found.</div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-muted-foreground">{error.message}</div>
  ),
});

function CategoryDetail() {
  const { cat } = Route.useLoaderData() as {
    cat: (typeof rightsCategories)[number];
  };

  return <CategoryDetailContent categorySlug={cat.slug} />;
}
