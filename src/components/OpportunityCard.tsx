import { Bookmark, BookmarkCheck, ChevronRight } from 'lucide-react';
import type { MatchAnalysis, Opportunity } from '../types.ts';

interface OpportunityCardProps {
  opportunity: Opportunity;
  match: MatchAnalysis;
  saved: boolean;
  onViewDetails: (opp: Opportunity) => void;
  onToggleSave: (opp: Opportunity) => void;
}

export function OpportunityCard({
  opportunity,
  match,
  saved,
  onViewDetails,
  onToggleSave,
}: OpportunityCardProps) {
  const fundingColor =
    opportunity.fundingType === 'Fully Funded' || opportunity.fundingType === 'Paid'
      ? 'text-emerald-700 dark:text-emerald-400'
      : opportunity.fundingType === 'Unpaid'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-slate-600 dark:text-slate-300';

  const statusLabel =
    opportunity.status === 'closing_soon'
      ? 'Closing soon'
      : opportunity.status === 'expired' || opportunity.status === 'closed'
        ? 'Closed'
        : opportunity.verificationStatus === 'verified'
          ? 'Verified'
          : 'Pending review';

  const statusColor =
    opportunity.status === 'closing_soon'
      ? 'text-amber-700 dark:text-amber-400'
      : opportunity.status === 'expired' || opportunity.status === 'closed'
        ? 'text-red-700 dark:text-red-400'
        : 'text-slate-500 dark:text-slate-400';

  return (
    <article className="group flex h-full flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-[#0B1F3A]/35 dark:border-[#1E2D45] dark:bg-[#0F1A2C] dark:hover:border-[#D4B05E]/40">
      <div>
        {/* Quiet unboxed metadata header — zero static pills */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-[#0B1F3A] dark:text-[#D4B05E]">{opportunity.category}</span>
            <span aria-hidden="true">·</span>
            <span>{opportunity.country}</span>
            {opportunity.workArrangement && (
              <>
                <span aria-hidden="true">·</span>
                <span>{opportunity.workArrangement}</span>
              </>
            )}
          </div>
          <span
            className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#96752B] dark:text-[#D4B05E]"
            title={match.eligibilitySummary}
          >
            {match.matchPercentage}% match
          </span>
        </div>

        <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-[#0B1F3A] group-hover:text-[#1E3F6E] dark:text-slate-100 dark:group-hover:text-[#D4B05E]">
          <button
            type="button"
            onClick={() => onViewDetails(opportunity)}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#B08D3B]"
          >
            {opportunity.title}
          </button>
        </h3>

        <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">{opportunity.organization}</p>

        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
          {opportunity.eligibleNationalities || opportunity.description}
        </p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-3.5 dark:border-[#1E2D45]">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <div>
            <span className="text-slate-400 dark:text-slate-500">Funding</span>
            <p className={`mt-0.5 font-medium ${fundingColor}`}>{opportunity.fundingType}</p>
          </div>
          <div>
            <span className="text-slate-400 dark:text-slate-500">Deadline</span>
            <p className="mt-0.5 truncate font-mono text-[11px] font-medium tabular-nums text-slate-700 dark:text-slate-300">
              {opportunity.deadline || 'Check portal'}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 truncate">
            <span className={`font-medium ${statusColor}`}>{statusLabel}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span className="truncate font-mono tabular-nums text-slate-400 dark:text-slate-500">
              {opportunity.publishedDate || opportunity.lastVerifiedDate || 'Official'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleSave(opportunity)}
              aria-label={saved ? 'Remove from saved' : 'Save opportunity'}
              className={`rounded-md p-2 ${
                saved
                  ? 'text-[#96752B] hover:bg-[#F6EED9] dark:text-[#D4B05E] dark:hover:bg-[#D4B05E]/15'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(opportunity)}
              className="flex items-center gap-1 whitespace-nowrap rounded-md bg-[#0B1F3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#132d52] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-[#B08D3B] dark:hover:text-[#09111E]"
            >
              <span>View Details</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
