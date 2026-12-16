import gameStats from "@/data/gameStats.json";

export type PlayResultBreakdown = {
  positive: number;
  neutral: number;
  lost: number;
};

export type CarriesStats = {
  total: number;
  inTransition: number;
  inPossession: number;
  transitionPositive: number;
  possessionPositive: number;
  videoLink: string;
};

export type FinalThirdActionsStats = {
  total: number;
  positive: number;
  neutral: number;
  lost: number;
  shots: number;
  /** Shot map, only tracked for some matches. */
  shotsOnTarget?: number;
  shotsOffTarget?: number;
  shotsInsideBox?: number;
  shotsOutsideBox?: number;
  passWithShotOpportunity: number;
  videoLink: string;
};

/** High-level match numbers shown in the "Stats" summary topic. */
export type MatchSummary = {
  passes: number;
  accurate: number;
  inaccurate: number;
  keyPasses: number;
  offensiveWon: number;
  offensiveLost: number;
  interceptions: number;
  recoveries: number;
  goals: number;
  assists: number;
};

export type MatchStats = {
  id: string;
  kind: "session";
  label: string;
  shortLabel: string;
  logo: string;
  games?: number;
  /** Season numbers divided by the games played. */
  perGame?: boolean;
  /** Averages are per 90 minutes played instead of per game. */
  per90?: boolean;
  /** Tournament or event the match belongs to. */
  event?: string;
  /** Minutes played, when shorter than a full match. */
  minutes?: number;
  /** Numbers projected to a full match. */
  projected?: boolean;
  summary?: MatchSummary;
  /** Games that contributed summary data (Season only). */
  summaryGames?: number;
  /** Games that contributed shot detail data (Season only). */
  shotGames?: number;
  carries: CarriesStats;
  finalThirdActions: FinalThirdActionsStats;
  videos?: { label: string; url: string }[];
};

export type StatsReport = {
  meta: {
    title: string;
    subtitle: string;
    session: string;
  };
  player: {
    name: string;
    club: string;
    clubLogo: string;
    photo: string;
  };
  matches: MatchStats[];
};

/** Shape consumed by the report UI and PDF export for one match. */
export type GameStats = {
  meta: {
    title: string;
    subtitle: string;
    session: string;
    fileSlug?: string;
    games?: number;
    perGame?: boolean;
    per90?: boolean;
    summaryGames?: number;
  };
  player: StatsReport["player"];
  match: {
    label: string;
    logo: string;
  };
  summary?: MatchSummary;
  carries: CarriesStats;
  finalThirdActions: FinalThirdActionsStats;
  videos?: { label: string; url: string }[];
};

export function getStatsReport(): StatsReport {
  return gameStats as StatsReport;
}

/** Average per recorded game, with one decimal when it is not a whole number. */
export function perGame(total: number, games: number): string {
  const value = games > 0 ? total / games : 0;
  const rounded = Math.round(value * 10) / 10;
  return rounded.toFixed(1).replace(/\.0$/, "");
}

/** Sum every field of a summary; partial summaries stay undefined so the topic is skipped. */
function combineSummaries(summaries: MatchSummary[]): MatchSummary | undefined {
  if (summaries.length === 0) return undefined;
  return summaries.reduce((sum, item) => ({
    passes: sum.passes + item.passes,
    accurate: sum.accurate + item.accurate,
    inaccurate: sum.inaccurate + item.inaccurate,
    keyPasses: sum.keyPasses + item.keyPasses,
    offensiveWon: sum.offensiveWon + item.offensiveWon,
    offensiveLost: sum.offensiveLost + item.offensiveLost,
    interceptions: sum.interceptions + item.interceptions,
    recoveries: sum.recoveries + item.recoveries,
    goals: sum.goals + item.goals,
    assists: sum.assists + item.assists,
  }));
}

/** Combined totals across every session match, with per-game averages in the UI. */
export function seasonMatch(matches: MatchStats[]): MatchStats {
  const sessions = matches.filter((match) => match.id !== "season");
  const sumCarries = (pick: (c: CarriesStats) => number) =>
    sessions.reduce((sum, match) => sum + pick(match.carries), 0);
  const sumFinal = (pick: (f: FinalThirdActionsStats) => number) =>
    sessions.reduce((sum, match) => sum + pick(match.finalThirdActions), 0);
  const summaries = sessions.flatMap((match) => (match.summary ? [match.summary] : []));

  return {
    id: "season",
    kind: "session",
    label: "Season",
    shortLabel: "Season",
    logo: "",
    games: sessions.length,
    summary: summaries.length > 0 ? combineSummaries(summaries) : undefined,
    summaryGames: summaries.length > 0 ? summaries.length : undefined,
    shotGames: sessions.some((match) => match.finalThirdActions.shotsOnTarget != null)
      ? sessions.filter((match) => match.finalThirdActions.shotsOnTarget != null).length
      : undefined,
    carries: {
      total: sumCarries((c) => c.total),
      inTransition: sumCarries((c) => c.inTransition),
      inPossession: sumCarries((c) => c.inPossession),
      transitionPositive: sumCarries((c) => c.transitionPositive),
      possessionPositive: sumCarries((c) => c.possessionPositive),
      videoLink: "",
    },
    finalThirdActions: {
      total: sumFinal((f) => f.total),
      positive: sumFinal((f) => f.positive),
      neutral: sumFinal((f) => f.neutral),
      lost: sumFinal((f) => f.lost),
      shots: sumFinal((f) => f.shots),
      ...(sessions.some((match) => match.finalThirdActions.shotsOnTarget != null)
        ? {
            shotsOnTarget: sumFinal((f) => f.shotsOnTarget ?? 0),
            shotsOffTarget: sumFinal((f) => f.shotsOffTarget ?? 0),
            shotsInsideBox: sumFinal((f) => f.shotsInsideBox ?? 0),
            shotsOutsideBox: sumFinal((f) => f.shotsOutsideBox ?? 0),
          }
        : {}),
      passWithShotOpportunity: sumFinal((f) => f.passWithShotOpportunity),
      videoLink: "",
    },
    videos: [],
  };
}

/** Whole numbers stay as they are; averages show one decimal, or always one when `fixed` (per-game Season). */
export function formatCount(value: number, fixed = false): string {
  if (fixed) return value.toFixed(1);
  if (Number.isInteger(value)) return String(value);
  return (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
}

function scaleNumbers<T>(value: T, factor: number): T {
  if (typeof value === "number") return (value * factor) as T;
  if (Array.isArray(value) || value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, scaleNumbers(item, factor)]),
  ) as T;
}

/** Season match with every absolute number divided by the games played. Shares stay the same. */
export function perGameMatch(season: MatchStats): MatchStats {
  const games = season.games ?? 0;
  const factor = games > 0 ? 1 / games : 0;

  return {
    ...season,
    label: "Season · Per game",
    summary: scaleNumbers(season.summary, season.summaryGames ? 1 / season.summaryGames : factor),
    carries: scaleNumbers(season.carries, factor),
    finalThirdActions: {
      ...scaleNumbers(season.finalThirdActions, factor),
      ...(season.shotGames
        ? {
            shotsOnTarget: (season.finalThirdActions.shotsOnTarget ?? 0) / season.shotGames,
            shotsOffTarget: (season.finalThirdActions.shotsOffTarget ?? 0) / season.shotGames,
            shotsInsideBox: (season.finalThirdActions.shotsInsideBox ?? 0) / season.shotGames,
            shotsOutsideBox: (season.finalThirdActions.shotsOutsideBox ?? 0) / season.shotGames,
          }
        : {}),
    },
    perGame: true,
  };
}

/** Match numbers projected to a full game from the minutes actually played, rounded to whole numbers. */
export function projectedMatch(match: MatchStats, targetMinutes = 90): MatchStats {
  const minutes = match.minutes ?? targetMinutes;
  const factor = minutes > 0 ? targetMinutes / minutes : 1;
  const r = (value: number) => Math.round(value * factor);
  const { summary, carries, finalThirdActions: ft } = match;
  const accurate = summary ? r(summary.accurate) : 0;
  const inaccurate = summary ? r(summary.inaccurate) : 0;
  const inTransition = r(carries.inTransition);
  const inPossession = r(carries.inPossession);
  const positive = r(ft.positive);
  const neutral = r(ft.neutral);
  const lost = r(ft.lost);
  const optional = (value?: number) => (value != null ? r(value) : undefined);

  return {
    ...match,
    label: `${match.label} · Proj. 90'`,
    summary: summary
      ? {
          passes: accurate + inaccurate,
          accurate,
          inaccurate,
          keyPasses: r(summary.keyPasses),
          offensiveWon: r(summary.offensiveWon),
          offensiveLost: r(summary.offensiveLost),
          interceptions: r(summary.interceptions),
          recoveries: r(summary.recoveries),
          goals: r(summary.goals),
          assists: r(summary.assists),
        }
      : undefined,
    carries: {
      ...carries,
      total: inTransition + inPossession,
      inTransition,
      inPossession,
      transitionPositive: Math.min(r(carries.transitionPositive), inTransition),
      possessionPositive: Math.min(r(carries.possessionPositive), inPossession),
    },
    finalThirdActions: {
      ...ft,
      total: positive + neutral + lost,
      positive,
      neutral,
      lost,
      shots: r(ft.shots),
      shotsOnTarget: optional(ft.shotsOnTarget),
      shotsOffTarget: optional(ft.shotsOffTarget),
      shotsInsideBox: optional(ft.shotsInsideBox),
      shotsOutsideBox: optional(ft.shotsOutsideBox),
      passWithShotOpportunity: r(ft.passWithShotOpportunity),
    },
    projected: true,
  };
}

/** Combined numbers scaled to 90 minutes, using the minutes played in each match (90 when not recorded). */
export function per90Match(combined: MatchStats, matches: MatchStats[]): MatchStats {
  const minutes = matches.reduce((sum, match) => sum + (match.minutes ?? 90), 0);
  const factor = minutes > 0 ? 90 / minutes : 0;

  return {
    ...combined,
    label: `${combined.label} · Per 90'`,
    summary: scaleNumbers(combined.summary, factor),
    carries: scaleNumbers(combined.carries, factor),
    finalThirdActions: scaleNumbers(combined.finalThirdActions, factor),
    minutes,
    perGame: true,
    per90: true,
  };
}

/** Caption suffix for combined numbers (Season or Fest). */
export function combinedNote(games: number, perGame?: boolean, per90?: boolean): string {
  if (per90) return `average per 90 minutes across ${games} matches`;
  if (perGame) return `average per game across ${games} matches`;
  return `${games} matches combined`;
}

export function toGameStats(report: StatsReport, match: MatchStats): GameStats {
  const games = match.games ?? 1;
  return {
    meta: {
      ...report.meta,
      subtitle: match.label,
      fileSlug: `${report.meta.session}-${match.id}${match.per90 ? "-per-90" : match.perGame ? "-per-game" : ""}${match.projected ? "-proj-90" : ""}`,
      games,
      perGame: match.perGame,
      per90: match.per90,
      summaryGames: match.summaryGames,
    },
    player: report.player,
    match: {
      label: match.label,
      logo: match.logo,
    },
    summary: match.summary,
    carries: match.carries,
    finalThirdActions: match.finalThirdActions,
    videos: match.videos,
  };
}

export function clipUrl(videos: { label: string; url: string }[] | undefined, ...aliases: string[]): string | undefined {
  if (!videos?.length) return undefined;
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const keys = new Set(aliases.map(normalize));
  return videos.find((video) => keys.has(normalize(video.label)))?.url;
}

/** In a combined view (Fest) a play icon points at a clip name; a picker then lists each match's clip. */
export const COMBINED_CLIP_PREFIX = "#match-clip:";

export function isCombinedClipHref(href: string | undefined): boolean {
  return href?.startsWith(COMBINED_CLIP_PREFIX) ?? false;
}

const normalizeClipLabel = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/** One entry per clip label recorded with a link in at least one of the matches. */
export function combinedVideos(matches: MatchStats[]): { label: string; url: string }[] {
  const seen = new Map<string, string>();
  for (const match of matches) {
    for (const video of match.videos ?? []) {
      const key = normalizeClipLabel(video.label);
      if (video.url && !seen.has(key)) seen.set(key, video.label);
    }
  }
  return [...seen.values()].map((label) => ({ label, url: COMBINED_CLIP_PREFIX + encodeURIComponent(label) }));
}

export type CombinedClipChoice = { id: string; label: string; logo: string; url: string; order: number };

/** Matches that have a link for the clip named in a combined href, in match order. */
export function combinedClipChoices(matches: MatchStats[], href: string): { label: string; choices: CombinedClipChoice[] } {
  const label = decodeURIComponent(href.slice(COMBINED_CLIP_PREFIX.length));
  const choices = matches.flatMap((match, index) => {
    const url = clipUrl(match.videos, label);
    return url ? [{ id: match.id, label: match.label, logo: match.logo, url, order: index + 1 }] : [];
  });
  return { label, choices };
}

export function getFinalThirdBreakdown(stats: GameStats): PlayResultBreakdown {
  const { positive, neutral, lost } = stats.finalThirdActions;
  return { positive, neutral, lost };
}

export type ProgressPoint = {
  id: string;
  label: string;
  shortLabel: string;
  logo: string;
  volume: number;
  /** Success rate in percent (0-100), or a secondary count when rateIsPercent is false. */
  rate?: number;
  rateDetail?: string;
  /** Minutes played, when shorter than a full match. */
  minutes?: number;
  event?: string;
  /** Numbers projected to 90 minutes. */
  projected?: boolean;
};

export type ProgressMetric = {
  id: string;
  title: string;
  phase: "build-up" | "offensive" | "defensive" | "carrying" | "final-third";
  volumeLabel: string;
  rateLabel?: string;
  /** Set to false when the secondary series is a raw count instead of a percentage. */
  rateIsPercent?: boolean;
  points: ProgressPoint[];
};

/** Metrics tracked in every match, ready for match-by-match trend charts. Summary-only stats are left out. */
export function progressMetrics(matches: MatchStats[]): ProgressMetric[] {
  const base = (match: MatchStats) => ({
    id: match.id,
    label: match.label,
    shortLabel: match.shortLabel,
    logo: match.logo,
    minutes: match.minutes,
    event: match.event,
    projected: match.projected,
  });
  const rate = (good: number, total: number) => (total > 0 ? (good / total) * 100 : 0);

  const metrics: (ProgressMetric | null)[] = [
    {
      id: "passes",
      title: "Passes",
      phase: "build-up",
      volumeLabel: "Passes",
      rateLabel: "Accurate",
      points: matches.map((match) => {
        const passes = match.summary?.passes ?? 0;
        const accurate = match.summary?.accurate ?? 0;
        return {
          ...base(match),
          volume: passes,
          rate: rate(accurate, passes),
          rateDetail: `${accurate} of ${passes} accurate`,
        };
      }),
    },
    {
      id: "offensive-duels",
      title: "Offensive Duels",
      phase: "offensive",
      volumeLabel: "Duels",
      rateLabel: "Win Rate",
      points: matches.map((match) => {
        const won = match.summary?.offensiveWon ?? 0;
        const lost = match.summary?.offensiveLost ?? 0;
        const total = won + lost;
        return {
          ...base(match),
          volume: total,
          rate: rate(won, total),
          rateDetail: `${won} of ${total} won`,
        };
      }),
    },
    {
      id: "tackles",
      title: "Tackles",
      phase: "defensive",
      volumeLabel: "Tackles",
      points: matches.map((match) => ({
        ...base(match),
        volume: (match.summary?.interceptions ?? 0) + (match.summary?.recoveries ?? 0),
      })),
    },
    {
      id: "carries",
      title: "Carries",
      phase: "carrying",
      volumeLabel: "Carries",
      points: matches.map((match) => ({
        ...base(match),
        volume: match.carries.total,
      })),
    },
    {
      id: "transition-carries",
      title: "In Transition Carries",
      phase: "carrying",
      volumeLabel: "In Transition",
      rateLabel: "Positive",
      points: matches.map((match) => ({
        ...base(match),
        volume: match.carries.inTransition,
        rate: rate(match.carries.transitionPositive, match.carries.inTransition),
        rateDetail: `${match.carries.transitionPositive} of ${match.carries.inTransition} positive`,
      })),
    },
    {
      id: "possession-carries",
      title: "In Possession Carries",
      phase: "carrying",
      volumeLabel: "In Possession",
      rateLabel: "Positive",
      points: matches.map((match) => ({
        ...base(match),
        volume: match.carries.inPossession,
        rate: rate(match.carries.possessionPositive, match.carries.inPossession),
        rateDetail: `${match.carries.possessionPositive} of ${match.carries.inPossession} positive`,
      })),
    },
    {
      id: "final-third",
      title: "Final Third Actions",
      phase: "final-third",
      volumeLabel: "Actions",
      rateLabel: "Progressive",
      points: matches.map((match) => ({
        ...base(match),
        volume: match.finalThirdActions.total,
        rate: rate(match.finalThirdActions.positive, match.finalThirdActions.total),
        rateDetail: `${match.finalThirdActions.positive} of ${match.finalThirdActions.total} progressive`,
      })),
    },
    {
      id: "key-passes",
      title: "Key Passes",
      phase: "final-third",
      volumeLabel: "Key Passes",
      points: matches.map((match) => ({
        ...base(match),
        volume: match.summary?.keyPasses ?? match.finalThirdActions.passWithShotOpportunity,
      })),
    },
    {
      id: "shots",
      title: "Shots",
      phase: "final-third",
      volumeLabel: "Shots",
      points: matches.map((match) => ({
        ...base(match),
        volume: match.finalThirdActions.shots,
      })),
    },
  ];

  return metrics.filter((metric): metric is ProgressMetric => metric !== null);
}
