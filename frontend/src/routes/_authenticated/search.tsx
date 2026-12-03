// src/routes/_authenticated/search.tsx
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Search as SearchIcon,
  Bookmark,
  ExternalLink,
  Loader2,
  Scale,
  Info,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Building2,
  Gavel,
  ArrowRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getAuthSessionContext } from "@/lib/auth-helper";
import { useI18n } from "@/lib/i18n";
import { searchIndianLaws } from "@/lib/data/legal-statutes";
import {
  fetchCategorySections,
  fetchCategorySectionLaws,
  normalizeUiCategorySlug,
  searchConstitutionLawsByKeyword,
  COMMON_LEGAL_ISSUES,
  CategorySectionOption,
} from "@/lib/data/constitution-data";

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: (s: Record<string, unknown>): { category?: string; q?: string } => ({
    category: typeof s.category === "string" ? s.category : undefined,
    q: typeof s.q === "string" ? s.q : undefined,
  }),
  component: LegalSearchScreen,
});

interface LawDisplayItem {
  id: string;
  title: string;
  act_name?: string;
  section?: string;
  section_title?: string;
  description: string;
  category: string;
  category_slug?: string;
  classification?: string;
  trial_court?: string;
  source_url?: string;
  section_url?: string;
  match_type?: string;
  match_reason?: string;
}

const CATEGORIES = [
  { key: "search.selectCategory", value: "all" },
  { key: "cat.civil", value: "civil" },
  { key: "cat.consumer", value: "consumer" },
  { key: "cat.criminal", value: "criminal" },
  { key: "cat.cyber", value: "cyber" },
  { key: "cat.domestic", value: "domestic" },
  { key: "cat.general", value: "general" },
  { key: "cat.employee", value: "employee" },
  { key: "cat.property", value: "property" },
  { key: "cat.traffic", value: "traffic" },
  { key: "cat.women", value: "women" },
  { key: "cat.legalaid", value: "legalaid" },
  { key: "cat.scst", value: "scst" },
  { key: "cat.senior", value: "senior" },
  { key: "cat.child", value: "child" },
];

function LegalSearchScreen() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const searchParams = Route.useSearch();
  const initialCategory = searchParams.category
    ? normalizeUiCategorySlug(searchParams.category)
    : "all";
  const [query, setQuery] = useState(searchParams.q || "");
  const [category, setCategory] = useState(initialCategory);
  const [selectedIssueId, setSelectedIssueId] = useState<string>("");
  const [sectionOptions, setSectionOptions] = useState<CategorySectionOption[]>([]);
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>("");
  const [loadingSections, setLoadingSections] = useState(false);
  const [results, setResults] = useState<LawDisplayItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  // Fetch ONLY the section dropdown options when a specific category is selected
  useEffect(() => {
    setSelectedSectionKey("");
    setSelectedIssueId("");
    setResults([]);
    if (!category || category === "all") {
      setSectionOptions([]);
      return;
    }

    let isMounted = true;
    setLoadingSections(true);
    fetchCategorySections(category)
      .then((res) => {
        if (isMounted) setSectionOptions(res.sections || []);
      })
      .finally(() => {
        if (isMounted) setLoadingSections(false);
      });

    return () => {
      isMounted = false;
    };
  }, [category]);

  // Fetch ONLY the respective law(s) when a section is chosen from the dropdown
  useEffect(() => {
    if (!category || category === "all" || !selectedSectionKey || query.trim()) {
      return;
    }

    let isMounted = true;
    setLoading(true);
    fetchCategorySectionLaws(category, selectedSectionKey)
      .then((res) => {
        if (!isMounted) return;
        const formatted: LawDisplayItem[] = (res.laws || []).map((item) => ({
          id: item.id || item.key,
          title: item.title,
          act_name: item.actName,
          section: item.section,
          section_title: `${item.section} — ${item.actName}`,
          description: item.description,
          category: item.category,
          category_slug: category,
          classification: item.classification,
          trial_court: item.trialCourt,
          source_url: item.officialUrl,
          section_url: item.sectionUrl,
        }));
        setResults(formatted);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [category, selectedSectionKey]);

  const executeSearch = async (e?: React.FormEvent, overrideQuery?: string, overrideCategory?: string) => {
    if (e) e.preventDefault();
    const trimmed = (overrideQuery !== undefined ? overrideQuery : query).trim();
    const activeCat = overrideCategory !== undefined ? overrideCategory : category;

    // Never fetch or display all laws across all categories when no query and no section are chosen
    if (!trimmed) {
      if (activeCat === "all" || !selectedSectionKey) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await fetchCategorySectionLaws(activeCat, selectedSectionKey);
        setResults(
          (res.laws || []).map((item) => ({
            id: item.id || item.key,
            title: item.title,
            act_name: item.actName,
            section: item.section,
            section_title: `${item.section} — ${item.actName}`,
            description: item.description,
            category: item.category,
            category_slug: activeCat,
            classification: item.classification,
            trial_court: item.trialCourt,
            source_url: item.officialUrl,
            section_url: item.sectionUrl,
          })),
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (trimmed) params.append("q", trimmed);
      if (activeCat && activeCat !== "all") params.append("category", activeCat);

      let dataResults: any[] = [];
      try {
        const res = await fetch(`/api/search?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          dataResults = data.results || [];
        }
      } catch (networkErr) {
        console.warn("API Search network error, falling back to local statutes:", networkErr);
      }

      if (dataResults.length > 0) {
        const formatted: LawDisplayItem[] = dataResults.map((r: any) => ({
          id: r.id,
          title: r.title,
          act_name: r.act_name,
          section: r.section,
          section_title: r.section_title,
          description: r.description,
          category: r.category || activeCat,
          category_slug: r.category_slug,
          classification: r.classification,
          trial_court: r.trial_court,
          source_url: r.official_url || r.source_url,
          section_url: r.section_url,
          match_type: r.match_type,
          match_reason: r.match_reason,
        }));
        setResults(formatted);
      } else {
        const localMatches = searchIndianLaws(trimmed, activeCat);
        const fallbackFormatted: LawDisplayItem[] = localMatches.map((m) => ({
          id: m.statute.id,
          title: m.statute.title,
          act_name: m.statute.actName,
          section: m.statute.section,
          section_title: m.statute.sectionTitle,
          description: m.statute.summary,
          category: m.statute.category,
          category_slug: m.statute.categorySlug,
          classification: m.statute.classification,
          trial_court: m.statute.trialCourt,
          source_url: m.statute.officialUrl,
          section_url: m.statute.sectionUrl,
          match_type: m.matchType,
          match_reason: m.matchedReason,
        }));
        const constMatches = searchConstitutionLawsByKeyword(trimmed, activeCat).map((c) => ({
          id: c.key,
          title: `${c.actName} — ${c.section}: ${c.title}`,
          act_name: c.actName,
          section: c.section,
          section_title: `${c.section} (${c.partTitle || "Constitution"})`,
          description: c.description,
          category: c.category,
          category_slug: activeCat,
          classification: c.classification,
          trial_court: c.trialCourt,
          source_url: c.officialUrl,
          section_url: c.sectionUrl,
          match_type: "keyword",
          match_reason: `Constitutional provision in ${c.category}`,
        }));
        setResults([...fallbackFormatted, ...constMatches]);
      }
    } catch (err) {
      console.error(err);
      toast.error("Error retrieving legal search results.");
    } finally {
      setLoading(false);
    }
  };

  const handleIssueDropdownChange = (issueId: string) => {
    setSelectedIssueId(issueId);
    setSelectedSectionKey("");
    if (!issueId) {
      setQuery("");
      setResults([]);
      return;
    }
    const found = COMMON_LEGAL_ISSUES.find((i) => i.id === issueId);
    if (found) {
      setQuery(found.keyword);
      executeSearch(undefined, found.keyword, category);
    }
  };

  const filteredCommonIssues =
    category === "all"
      ? COMMON_LEGAL_ISSUES
      : COMMON_LEGAL_ISSUES.filter((i) => i.category === category);
  const issueGroups = Array.from(new Set(filteredCommonIssues.map((i) => i.group)));

  const toggleBookmark = async (e: React.MouseEvent, item: LawDisplayItem) => {
    e.stopPropagation();
    try {
      const auth = await getAuthSessionContext();
      if (!auth) {
        toast.error("Please sign in to bookmark laws.");
        return;
      }

      const newSet = new Set(bookmarkedIds);
      if (newSet.has(item.id)) {
        newSet.delete(item.id);
        toast.success("Bookmark removed.");
      } else {
        newSet.add(item.id);
        await fetch("/api/bookmarks", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...auth.headers,
          },
          body: JSON.stringify({
            law_id: item.id,
            title: item.title,
            category: item.category,
            source_url: item.source_url,
          }),
        });
        toast.success("Law saved to bookmarks!");
      }
      setBookmarkedIds(newSet);
    } catch (e) {
      toast.error("Failed to update bookmark.");
    }
  };

  const handleCardClick = (id: string) => {
    if (id.startsWith("art:") || id.startsWith("stat:")) {
      if (category && category !== "all") {
        navigate({ to: `/rights/${category}` as any });
      }
      return;
    }
    navigate({ to: `/laws/${id}` as any });
  };

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto px-4 sm:px-6">
      {/* Official Awareness Disclaimer */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2.5">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          {t("search.disclaimer")}
        </span>
      </div>

      {/* Screen Title */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold font-display flex items-center gap-2.5 text-foreground">
          <Scale className="w-7 h-7 text-primary" /> {t("search.title")}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t("search.subtitle")}
        </p>
      </div>

      {/* Search Input Bar */}
      <form onSubmit={executeSearch} className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t("search.placeholder")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (selectedIssueId) setSelectedIssueId("");
            }}
            className="pl-10 h-12 rounded-2xl bg-card border-border text-sm"
          />
        </div>
        <Button type="submit" disabled={loading} className="h-12 px-6 rounded-2xl font-semibold text-sm">
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <SearchIcon className="w-4 h-4 mr-1" />}
          {t("search.btn")}
        </Button>
      </form>

      {/* Common Legal Issues & Important Keywords Dropdown */}
      <div className="rounded-3xl border border-primary/20 bg-card p-4 shadow-sm space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="common-issues-select" className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            {t("search.quickSelect")}
          </label>
          {selectedIssueId && (
            <button
              type="button"
              onClick={() => handleIssueDropdownChange("")}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              {t("search.clearIssue")}
            </button>
          )}
        </div>
        <select
          id="common-issues-select"
          value={selectedIssueId}
          onChange={(e) => handleIssueDropdownChange(e.target.value)}
          className="w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="">
            — Choose a Common Legal Issue or Important Keyword ({filteredCommonIssues.length} topics) —
          </option>
          {issueGroups.map((grp) => (
            <optgroup key={grp} label={grp}>
              {filteredCommonIssues
                .filter((i) => i.group === grp)
                .map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    {issue.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => {
              setCategory(c.value);
            }}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              category === c.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {t(c.key)}
          </button>
        ))}
      </div>

      {/* Category-Scoped Section / Article Dropdown */}
      {category !== "all" && (
        <div className="rounded-3xl border border-primary/20 bg-card p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="search-section-select" className="text-xs font-bold text-foreground">
              {t(CATEGORIES.find((c) => c.value === category)?.key || "search.selectCategory")}
            </label>
            {selectedSectionKey && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSectionKey("");
                  setResults([]);
                }}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                {t("search.clearSection")}
              </button>
            )}
          </div>
          <select
            id="search-section-select"
            value={selectedSectionKey}
            onChange={(e) => setSelectedSectionKey(e.target.value)}
            disabled={loadingSections}
            className="w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-xs sm:text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">
              {loadingSections
                ? "Loading sections for this category..."
                : `— Select a Section / Article (${sectionOptions.length} available) —`}
            </option>
            {sectionOptions.filter((o) => o.type === "constitutional").length > 0 && (
              <optgroup label="Constitution of India — Articles">
                {sectionOptions
                  .filter((o) => o.type === "constitutional")
                  .map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
              </optgroup>
            )}
            {sectionOptions.filter((o) => o.type === "statutory").length > 0 && (
              <optgroup label="Statutory Acts & Sections">
                {sectionOptions
                  .filter((o) => o.type === "statutory")
                  .map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
              </optgroup>
            )}
          </select>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          {t("search.showingCount", { count: results.length })}
          {category !== "all" && ` · ${t(CATEGORIES.find((c) => c.value === category)?.key || "search.selectCategory")}`}
          {query.trim() && ` · "${query.trim()}"`}
        </span>
        {query.trim() && (
          <span className="flex items-center gap-1 text-primary font-medium">
            <Sparkles className="w-3.5 h-3.5" /> Keyword + Semantic Search Active
          </span>
        )}
      </div>

      {/* Search Results List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-16 text-sm text-muted-foreground flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span>Searching official Indian statutes and legal gazettes...</span>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-16 rounded-3xl border border-dashed border-border bg-card/50 p-8 space-y-3">
            <SearchIcon className="w-10 h-10 text-muted-foreground mx-auto" />
            <h3 className="font-bold text-base text-foreground">
              {!query.trim() && category === "all"
                ? t("search.emptyTitle")
                : !query.trim() && category !== "all" && !selectedSectionKey
                ? `${t("search.selectCategory")} — ${t(CATEGORIES.find((c) => c.value === category)?.key || "search.selectCategory")}`
                : "No statutory sections found"}
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {!query.trim() && category === "all"
                ? "Choose any legal category above to pick a specific section from its dropdown, or type keywords like 'salary delay', 'Article 21', or 'refund'."
                : !query.trim() && category !== "all" && !selectedSectionKey
                ? "Use the Section / Article dropdown above to view the respective laws for a specific section in this category."
                : "We couldn't find laws matching your specific keywords. Try selecting a category and choosing a section from the dropdown."}
            </p>
            {(query.trim() || selectedSectionKey || selectedIssueId) && (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setSelectedSectionKey("");
                  setSelectedIssueId("");
                  setResults([]);
                }}
                className="rounded-xl mt-2 text-xs"
              >
                Clear Selection
              </Button>
            )}
          </div>
        ) : (
          results.map((item) => (
            <div
              key={item.id}
              onClick={() => handleCardClick(item.id)}
              className="group p-5 sm:p-6 rounded-3xl border border-border bg-card space-y-4 shadow-sm hover:border-primary hover:shadow-md transition-all cursor-pointer relative"
            >
              {/* Card Top: Badges & Bookmark */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">
                    {item.category}
                  </span>

                  {item.classification && (
                    <span className="px-2 py-0.5 rounded-full bg-secondary text-foreground text-[10px] font-mono font-medium border border-border">
                      ⚖️ {item.classification}
                    </span>
                  )}

                  {item.match_type && query.trim() && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 ${
                        item.match_type === "exact_section"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {item.match_reason || item.match_type}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => toggleBookmark(e, item)}
                  className={`p-2 rounded-xl border transition-all ${
                    bookmarkedIds.has(item.id)
                      ? "bg-amber-500/10 border-amber-500/30 text-amber-500"
                      : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                  }`}
                  title="Bookmark Law"
                >
                  <Bookmark className={`w-4 h-4 ${bookmarkedIds.has(item.id) ? "fill-amber-500" : ""}`} />
                </button>
              </div>

              {/* Title & Section */}
              <div>
                <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors flex items-center justify-between gap-2">
                  <span>{item.title}</span>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                </h3>
                {item.section_title && (
                  <p className="text-xs font-semibold text-primary mt-0.5">{item.section_title}</p>
                )}
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed font-normal">
                {item.description}
              </p>

              {/* Bottom Row: CTA & External Links */}
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                {/* Primary CTA */}
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary group-hover:underline">
                  <span>View What is Law, Why it Applies & Where to Apply</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>

                {/* Secondary External Links */}
                <div className="flex items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
                  {item.section_url && (
                    <a
                      href={item.section_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                      title="View exact statutory section text on Indian Kanoon"
                    >
                      Exact Section <Scale className="w-3 h-3" />
                    </a>
                  )}
                  {item.source_url && (
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:underline"
                      title="Open official Ministry Gazette PDF publication"
                    >
                      Gazette PDF <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
