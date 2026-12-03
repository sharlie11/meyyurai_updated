// src/components/LawDetailContent.tsx
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Scale,
  ArrowLeft,
  ShieldCheck,
  Building2,
  FileText,
  ListChecks,
  ExternalLink,
  Phone,
  Bookmark,
  Sparkles,
  AlertTriangle,
  Gavel,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { IndianLawStatute, getIndianLawById, INDIAN_LAWS_DATABASE } from "@/lib/data/legal-statutes";

interface LawDetailContentProps {
  lawId: string;
  onBack?: () => void;
}

export function LawDetailContent({ lawId, onBack }: LawDetailContentProps) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [showBareAct, setShowBareAct] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);

  // Retrieve statute from database
  const law: IndianLawStatute | undefined =
    getIndianLawById(lawId) ||
    INDIAN_LAWS_DATABASE.find(
      (l) =>
        l.id.toLowerCase() === lawId.toLowerCase() ||
        l.title.toLowerCase().includes(lawId.toLowerCase()) ||
        l.section.toLowerCase().includes(lawId.toLowerCase())
    );

  if (!law) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 text-center space-y-4">
        <Scale className="w-12 h-12 text-muted-foreground mx-auto" />
        <h2 className="text-xl font-bold">Law or Statute Not Found</h2>
        <p className="text-sm text-muted-foreground">
          The requested statutory section ("{lawId}") could not be located in our verified Indian laws registry.
        </p>
        <Button onClick={() => (onBack ? onBack() : navigate({ to: "/search" }))} variant="outline" className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Legal Search
        </Button>
      </div>
    );
  }

  const handleCopyBareAct = () => {
    navigator.clipboard.writeText(law.bareActText);
    setCopied(true);
    toast.success("Bare Act statutory text copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: law.title,
        text: `${law.title} — Legal explanation on Meyyurai: ${law.summary}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleToggleBookmark = () => {
    setBookmarked(!bookmarked);
    toast.success(bookmarked ? "Removed from bookmarks" : "Saved to your Legal Bookmarks");
  };

  const handleAskAI = () => {
    const prompt = encodeURIComponent(
      `Please explain how ${law.actName} (${law.section}: ${law.sectionTitle}) applies to my situation and guide me on the next legal steps.`
    );
    navigate({ to: "/assistant" as any });
  };

  const handleDraftComplaint = () => {
    navigate({ to: "/complaints/create" as any });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16 px-4 sm:px-6">
      {/* Top Header & Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          onClick={() => (onBack ? onBack() : navigate({ to: "/search" }))}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Laws & Search
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="p-2 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
            title="Share this law"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleToggleBookmark}
            className={`p-2 rounded-xl border transition-colors ${
              bookmarked
                ? "bg-amber-500/10 border-amber-500/30 text-amber-500"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
            title="Bookmark Law"
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? "fill-amber-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* Main Law Title Banner */}
      <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-bold tracking-wide uppercase">
            {law.category}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Official Indian Statutory Law
          </span>
          {law.classification && (
            <span className="px-3 py-1 rounded-full bg-secondary text-foreground text-xs font-mono font-medium">
              ⚖️ {law.classification}
            </span>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground tracking-tight">
            {law.actName}
          </h1>
          <p className="text-lg sm:text-xl font-semibold text-primary mt-1">
            {law.section} — {law.sectionTitle}
          </p>
        </div>

        <p className="text-sm sm:text-base text-foreground/90 leading-relaxed font-medium">
          {law.summary}
        </p>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
          <Button
            onClick={handleAskAI}
            className="rounded-xl bg-primary text-primary-foreground font-semibold text-xs px-4 py-2 h-auto flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" /> Ask AI About This Law
          </Button>

          <Button
            onClick={handleDraftComplaint}
            variant="outline"
            className="rounded-xl border-primary/30 text-primary hover:bg-primary/10 font-semibold text-xs px-4 py-2 h-auto flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" /> Draft Notice / Complaint
          </Button>

          <a
            href={law.sectionUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 rounded-xl transition-colors"
          >
            <Scale className="w-3.5 h-3.5" /> Exact Section on Indian Kanoon ↗
          </a>

          <a
            href={law.officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground bg-secondary hover:bg-secondary/80 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Official Gazette PDF ↗
          </a>
        </div>
      </div>

      {/* Grid of Sections: WHAT IS THE LAW, WHY IT APPLIES, WHERE & HOW TO APPLY */}
      <div className="grid grid-cols-1 gap-8">
        {/* 1. WHAT IS THE LAW (Plain Explanation & Bare Act) */}
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm space-y-5">
          <div className="flex items-center gap-3 border-b border-border pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Scale className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-foreground">1. What is this Law? (Plain Language Explanation)</h2>
              <p className="text-xs text-muted-foreground">Detailed breakdown without confusing legal jargon</p>
            </div>
          </div>

          <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 text-sm leading-relaxed whitespace-pre-line">
            {law.whatIsTheLaw}
          </div>

          {/* Bare Act Text Accordion */}
          <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowBareAct(!showBareAct)}
                className="flex items-center gap-2 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                {showBareAct ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>Verbatim Statutory Bare Act Text</span>
              </button>

              <button
                type="button"
                onClick={handleCopyBareAct}
                className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground bg-card border border-border px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy Statutory Text"}</span>
              </button>
            </div>

            {showBareAct && (
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs font-mono text-foreground leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {law.bareActText}
              </div>
            )}
          </div>
        </section>

        {/* 2. WHY IT APPLIES (Scope, Conditions & Rights Guaranteed) */}
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-border pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-foreground">2. Why It Applies (Applicability & Purpose)</h2>
              <p className="text-xs text-muted-foreground">Conditions, triggers, and who this section protects</p>
            </div>
          </div>

          {/* Legislative Purpose */}
          <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 p-4 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Legislative Intent & Objective
            </h3>
            <p className="text-xs sm:text-sm text-foreground leading-relaxed font-medium">
              {law.whyItApplies.purpose}
            </p>
          </div>

          {/* Triggering Conditions & Who is Protected Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-primary" /> Situations That Trigger This Law
              </h3>
              <ul className="space-y-2">
                {law.whyItApplies.triggeringConditions.map((cond, i) => (
                  <li key={i} className="text-xs text-foreground/90 flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    <span>{cond}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Who is Legally Protected
              </h3>
              <ul className="space-y-2">
                {law.whyItApplies.whoIsProtected.map((prot, i) => (
                  <li key={i} className="text-xs text-foreground/90 flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{prot}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Guaranteed Rights List */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Inalienable Legal Rights Conferred Upon You
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {law.whyItApplies.guaranteedRights.map((right, i) => (
                <div key={i} className="p-3 rounded-xl border border-border bg-background flex items-start gap-2 text-xs font-medium text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{right}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. WHERE AND HOW TO APPLY (Authorities, Procedures & Evidence) */}
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-border pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-foreground">3. Where & How to Apply (Courts, Authorities & Process)</h2>
              <p className="text-xs text-muted-foreground">Where to go, step-by-step procedures, and what evidence is required</p>
            </div>
          </div>

          {/* Authority / Forum Card */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                  {law.whereAndHowToApply.forumType}
                </span>
                <h3 className="text-base font-bold text-foreground mt-1">
                  {law.whereAndHowToApply.forumName}
                </h3>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {law.whereAndHowToApply.helpline && (
                  <a
                    href={`tel:${law.whereAndHowToApply.helpline.split(" ")[0].trim()}`}
                    className="inline-flex items-center gap-1 bg-primary text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-xl hover:bg-primary/90 transition-colors shadow-xs"
                  >
                    <Phone className="w-3.5 h-3.5" /> {law.whereAndHowToApply.helpline}
                  </a>
                )}
                {law.whereAndHowToApply.portalUrl && (
                  <a
                    href={law.whereAndHowToApply.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 bg-secondary text-foreground text-xs font-semibold px-3 py-1.5 rounded-xl border border-border hover:bg-secondary/80 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-primary" /> Official Filing Portal
                  </a>
                )}
              </div>
            </div>

            <p className="text-xs text-foreground/90 font-medium">
              <strong>Jurisdiction & Venue:</strong> {law.whereAndHowToApply.jurisdictionRules}
            </p>
          </div>

          {/* Step-by-Step Action Plan */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-primary" /> Step-by-Step Filing Procedure
            </h3>
            <div className="space-y-2.5">
              {law.whereAndHowToApply.procedureSteps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 rounded-2xl bg-background border border-border">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                    {idx + 1}
                  </span>
                  <p className="text-xs sm:text-sm text-foreground leading-relaxed pt-0.5">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Required Documents Checklist */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" /> Required Documents & Evidence Checklist
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {law.whereAndHowToApply.requiredDocuments.map((doc, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-border bg-background flex items-start gap-2 text-xs font-medium text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Penalties & Reliefs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Relief & Compensation You Can Win
              </span>
              <ul className="space-y-1.5 pl-1">
                {law.whereAndHowToApply.remediesAndPenalties.reliefForComplainant.map((rel, i) => (
                  <li key={i} className="text-xs font-medium text-foreground flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{rel}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-destructive block flex items-center gap-1.5">
                <Gavel className="w-4 h-4" /> Penalties on Opposite Party / Offender
              </span>
              <p className="text-xs font-medium text-foreground leading-relaxed">
                {law.whereAndHowToApply.remediesAndPenalties.penaltyOnOppositeParty}
              </p>
              {law.punishment && (
                <p className="text-xs font-bold text-destructive pt-1 border-t border-destructive/20">
                  ⚠️ Statutory Punishment: {law.punishment}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 4. PRACTICAL REAL-WORLD EXAMPLE */}
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm space-y-4">
          <div className="flex items-center gap-3 border-b border-border pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-foreground">4. Practical Case Study & Real-World Example</h2>
              <p className="text-xs text-muted-foreground">How this statutory section protected an everyday citizen</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-background border border-border space-y-3">
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Example Scenario:</h3>
              <p className="text-xs sm:text-sm text-foreground mt-1 leading-relaxed">
                {law.realWorldExample.scenario}
              </p>
            </div>

            <div className="pt-2 border-t border-border">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider">How the Law Protected Them:</h3>
              <p className="text-xs sm:text-sm font-medium text-foreground mt-1 leading-relaxed">
                {law.realWorldExample.howLawHelped}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground/80 font-mono text-center pt-2">
            Official Source: {law.officialSource} • Trial Court: {law.trialCourt}
          </p>
        </section>
      </div>
    </div>
  );
}

