import type { MatchAnalysis, Opportunity, UserProfile } from '../types.ts';

/**
 * Computes a transparent, profile-driven match score prioritizing:
 * 1. Eligibility (citizenship / Pakistan eligibility)
 * 2. Fully funded scholarships & paid internships
 * 3. Legal specialization overlap
 * 4. Country & work arrangement preferences
 * 5. Approaching deadlines
 */
export function computeMatchScore(opp: Opportunity, profile: UserProfile | null): MatchAnalysis {
  const citizenship = (profile?.citizenship || '').toLowerCase();
  const isPakistani = citizenship.includes('pakistan');
  const interests = (profile?.legalInterests || []).map((f) => f.toLowerCase());
  const preferredCountries = (profile?.preferredCountries || []).map((c) => c.toLowerCase());
  const oppFields = (opp.legalFields || []).map((f) => f.toLowerCase());

  let score = 42;
  const reasons: string[] = [];
  const missingQualifications: string[] = [];
  const weaknesses: string[] = [];
  const suggestedImprovements: string[] = [];
  const preparationSteps: string[] = [
    'Review the official eligibility criteria and deadline directly on the source portal.',
    'Prepare updated academic transcripts and a tailored CV highlighting legal research.',
  ];

  // 1. Citizenship / Eligibility
  if (isPakistani) {
    if (opp.pakistanEligible === false) {
      score -= 28;
      weaknesses.push('Citizenship restriction: Pakistani nationals may not be eligible for standard tracks.');
      missingQualifications.push('Verify nationality eligibility exception on official vacancy notice.');
    } else if (opp.pakistanEligible === true) {
      score += 22;
      reasons.push('Explicitly open to Pakistani law students and graduates.');
      if (opp.region === 'Pakistan') {
        score += 6;
        reasons.push('Dedicated Pakistan track or local legal think tank opportunity.');
      }
    }
  } else if (opp.region === 'Global' || opp.region === 'International') {
    score += 18;
    reasons.push('Open internationally to eligible law applicants worldwide.');
  }

  // 2. Funding Priority
  if (opp.fundingType === 'Fully Funded') {
    score += 14;
    reasons.push('Fully funded scholarship/fellowship covering core tuition and living costs.');
  } else if (opp.fundingType === 'Paid') {
    score += 12;
    reasons.push('Paid legal internship offering financial compensation.');
  } else if (opp.fundingType === 'Partially Funded' || opp.fundingType === 'Stipend Only') {
    score += 6;
    reasons.push(`Offers partial financial assistance (${opp.fundingType}).`);
  } else if (opp.fundingType === 'Unpaid') {
    weaknesses.push('Unpaid opportunity — plan external sponsorship or remote flexibility.');
  }

  // 3. Legal Specialization Alignment
  const matchedFields = oppFields.filter((f) => interests.some((i) => i.includes(f) || f.includes(i)));
  if (matchedFields.length > 0) {
    score += Math.min(18, matchedFields.length * 7);
    reasons.push(`Aligns with your stated legal fields: ${matchedFields.slice(0, 3).join(', ')}.`);
  } else if (interests.length > 0) {
    weaknesses.push('Limited overlap with your selected legal specialization areas.');
  }

  // 4. Country & Arrangement Preference
  if (
    preferredCountries.length > 0 &&
    preferredCountries.some((c) => opp.country.toLowerCase().includes(c) || c.includes(opp.country.toLowerCase()))
  ) {
    score += 8;
    reasons.push(`Located in your preferred study/work region (${opp.country}).`);
  }
  if (
    profile?.workArrangement &&
    profile.workArrangement !== 'Any' &&
    opp.workArrangement === profile.workArrangement
  ) {
    score += 5;
    reasons.push(`Matches your ${opp.workArrangement.toLowerCase()} arrangement preference.`);
  }

  // 5. Academic Standing (CGPA) & Experience Checks (read-only — never modifies profile CGPA)
  const parsedCgpa = parseFloat(profile?.cgpa || '');
  if (!Number.isNaN(parsedCgpa) && parsedCgpa > 0) {
    if (parsedCgpa >= 3.3) {
      score += 8;
      reasons.push(`Strong CGPA (${profile!.cgpa} / ${profile!.cgpaScale || '4.00'}) meets competitive 2:1 / merit benchmarks.`);
    } else if (parsedCgpa >= 3.0) {
      score += 4;
      reasons.push(`CGPA (${profile!.cgpa} / ${profile!.cgpaScale || '4.00'}) satisfies common graduate eligibility thresholds.`);
    } else {
      weaknesses.push(`Verify minimum CGPA requirement against your recorded ${profile!.cgpa} / ${profile!.cgpaScale || '4.00'}.`);
    }
  }

  const hasExp = Boolean(
    profile?.internshipExperience?.trim() ||
      profile?.workExperience?.trim() ||
      profile?.researchExperience?.trim()
  );
  if (opp.requiredExperience && /2\s*year|two\s*year/i.test(opp.requiredExperience) && !hasExp) {
    score -= 10;
    missingQualifications.push('Program typically expects ~2 years of work/internship/volunteer experience.');
    suggestedImprovements.push('Log all internships, legal clinics, and part-time/volunteer hours in your profile.');
  }
  if (!profile?.languageTests?.trim() && opp.languageRequirements && /ielts|toefl/i.test(opp.languageRequirements)) {
    suggestedImprovements.push('Confirm whether IELTS/TOEFL score reports are required by the admitting institution.');
  }
  if (!profile?.onboardingComplete) {
    suggestedImprovements.push('Complete your academic & legal profile for sharper AI eligibility checks.');
  }

  // 6. Approaching Deadline boost
  if (opp.status === 'closing_soon') {
    score += 4;
    preparationSteps.unshift('Prioritize immediately — this opportunity is closing soon.');
  } else if (opp.status === 'expired' || opp.status === 'closed') {
    score -= 35;
    weaknesses.push('This cycle is currently marked expired or closed; prepare for the next annual intake.');
  }

  const clamped = Math.max(12, Math.min(98, Math.round(score)));
  const eligibilityStatus: MatchAnalysis['eligibilityStatus'] =
    opp.pakistanEligible === false && isPakistani
      ? 'May Not Meet Requirements'
      : clamped >= 78
        ? 'Eligible'
        : clamped >= 58
          ? 'Likely Eligible'
          : 'Conditional';

  if (reasons.length === 0) {
    reasons.push('Verified institutional program matching the global legal catalog.');
  }

  return {
    opportunityId: opp.id,
    matchPercentage: clamped,
    eligibilityStatus,
    eligibilitySummary:
      eligibilityStatus === 'Eligible'
        ? `Strong alignment with your current profile${profile?.citizenship ? ` (${profile.citizenship})` : ''}. Run an AI Deep Analysis for nuanced review.`
        : eligibilityStatus === 'May Not Meet Requirements'
          ? 'Your citizenship or core profile appears to face eligibility restrictions on this listing. Confirm directly on the official portal.'
          : 'Promising match with a few requirements to verify before preparing your submission.',
    reasons,
    missingQualifications,
    weaknesses,
    suggestedImprovements,
    preparationSteps,
    generatedBy: 'profile_match',
  };
}

export function isNewToday(opp: Opportunity): boolean {
  const today = new Date().toISOString().slice(0, 10);
  const discovered = (opp.dateDiscovered || '').slice(0, 10);
  const published = (opp.publishedDate || '').slice(0, 10);
  if (discovered === today || published === today) return true;
  // Also consider items discovered within the last 3 days as fresh if none today
  const ts = Date.parse(discovered || published || '');
  if (!Number.isNaN(ts)) {
    const diffDays = (Date.now() - ts) / (1000 * 60 * 60 * 24);
    return diffDays <= 3;
  }
  return false;
}
