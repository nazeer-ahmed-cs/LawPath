import type { DiscoverySource } from '../types.ts';

export const AUTHORITATIVE_SOURCES: DiscoverySource[] = [
  // United Nations
  {
    id: 'un-careers',
    name: 'UN Careers',
    group: 'United Nations',
    url: 'https://careers.un.org',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'un-ola',
    name: 'UN Office of Legal Affairs',
    group: 'United Nations',
    url: 'https://www.un.org/ola',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'undp',
    name: 'UNDP Careers',
    group: 'United Nations',
    url: 'https://www.undp.org/careers',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'unicef',
    name: 'UNICEF Internships',
    group: 'United Nations',
    url: 'https://www.unicef.org/careers/internships',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'unhcr',
    name: 'UNHCR Careers',
    group: 'United Nations',
    url: 'https://www.unhcr.org/get-involved/work-with-us',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'un-women',
    name: 'UN Women Careers',
    group: 'United Nations',
    url: 'https://www.unwomen.org/en/about-us/employment',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'ohchr',
    name: 'UN Human Rights (OHCHR)',
    group: 'United Nations',
    url: 'https://www.ohchr.org/en/about-us/fellowship-programmes',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  // International Courts
  {
    id: 'icj',
    name: 'International Court of Justice',
    group: 'International Courts',
    url: 'https://www.icj-cij.org/internships',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'icc',
    name: 'International Criminal Court',
    group: 'International Courts',
    url: 'https://www.icc-cpi.int/jobs/internships-and-visiting-professionals',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'itlos',
    name: 'International Tribunal for the Law of the Sea',
    group: 'International Courts',
    url: 'https://www.itlos.org/en/main/the-tribunal/internship-programme/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  // Legal Organizations
  {
    id: 'iba',
    name: 'International Bar Association',
    group: 'Legal Organizations',
    url: 'https://www.ibanet.org/Internships',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'icrc',
    name: 'International Committee of the Red Cross',
    group: 'Legal Organizations',
    url: 'https://careers.icrc.org',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'ilc',
    name: 'International Law Commission Seminar',
    group: 'Legal Organizations',
    url: 'https://legal.un.org/ilc/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'unidroit',
    name: 'UNIDROIT Research & Internships',
    group: 'Legal Organizations',
    url: 'https://www.unidroit.org/internships-and-research/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'rsil-pk',
    name: 'Research Society of International Law (Pakistan)',
    group: 'Pakistan Legal',
    url: 'https://rsilpak.org/careers/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  // Scholarship Organizations
  {
    id: 'daad',
    name: 'DAAD Scholarships',
    group: 'Scholarship Organizations',
    url: 'https://www.daad.de/en/studying-in-germany/scholarships/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'chevening',
    name: 'Chevening Scholarships (UK)',
    group: 'Scholarship Organizations',
    url: 'https://www.chevening.org/scholarships/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'fulbright-pk',
    name: 'Fulbright Pakistan (USEFP)',
    group: 'Scholarship Organizations',
    url: 'https://www.usefp.org/scholarships/fulbright-degree.cfm',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'erasmus-mundus',
    name: 'Erasmus Mundus Catalogue',
    group: 'Scholarship Organizations',
    url: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'commonwealth',
    name: 'Commonwealth Scholarships',
    group: 'Scholarship Organizations',
    url: 'https://cscuk.fcdo.gov.uk/scholarships/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'hec-pk',
    name: 'HEC Pakistan Scholarships',
    group: 'Pakistan Legal',
    url: 'https://www.hec.gov.pk/english/scholarshipsgrants/',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
  {
    id: 'oxford-law',
    name: 'Oxford Faculty of Law BCL/MJur',
    group: 'University Law Schools',
    url: 'https://www.law.ox.ac.uk/admissions/postgraduate/funding-and-scholarships',
    method: 'search_grounding',
    enabled: true,
    lastStatus: 'never_run',
    itemsFound: 0,
  },
];

const ALLOWED_HOST_SUFFIXES = [
  'un.org',
  'undp.org',
  'unicef.org',
  'unhcr.org',
  'unwomen.org',
  'ohchr.org',
  'icj-cij.org',
  'icc-cpi.int',
  'itlos.org',
  'ibanet.org',
  'icrc.org',
  'unidroit.org',
  'rsilpak.org',
  'daad.de',
  'chevening.org',
  'usefp.org',
  'europa.eu',
  'fcdo.gov.uk',
  'hec.gov.pk',
  'ox.ac.uk',
  'cam.ac.uk',
  'harvard.edu',
  'yale.edu',
  'lse.ac.uk',
  'sciencespo.fr',
  'geneva-academy.ch',
  'hagueacademy.nl',
  'asil.org',
  'biicl.org',
  'coursera.org',
];

function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '169.254.169.254'
  ) {
    return true;
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a === 169) {
      return true;
    }
  }
  return false;
}

export function isAllowedOfficialUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (isPrivateOrBlockedHost(parsed.hostname)) return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}

export async function checkSourceReachability(rawUrl: string): Promise<{
  url: string;
  reachable: boolean;
  statusCode: number | null;
  checkedAt: string;
  error?: string;
}> {
  const checkedAt = new Date().toISOString();
  if (!isAllowedOfficialUrl(rawUrl)) {
    return {
      url: rawUrl,
      reachable: false,
      statusCode: null,
      checkedAt,
      error: 'URL is outside the verified institutional source allowlist.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(rawUrl, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'LawPathAI-SourceVerifier/1.0 (+respecting robots.txt and rate limits)',
      },
    });
    const reachable = res.status >= 200 && res.status < 400;
    return {
      url: rawUrl,
      reachable,
      statusCode: res.status,
      checkedAt,
      error: reachable ? undefined : `Server responded with HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      url: rawUrl,
      reachable: false,
      statusCode: null,
      checkedAt,
      error: err instanceof Error ? err.message : 'Network check failed',
    };
  } finally {
    clearTimeout(timer);
  }
}
