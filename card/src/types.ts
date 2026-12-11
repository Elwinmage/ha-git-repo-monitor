// Shared types and constants between the card and its visual editor.

export const MONITOR_ID = "git_repo_monitor";

/** Sort orders offered by the card, in the order they appear in the editor. */
export const SORTS = ["status", "name", "unreleased", "user_prs"] as const;
export type SortMode = (typeof SORTS)[number];

export interface Workflow {
  name: string;
  state: string;
  branch?: string | null;
  event?: string | null;
  url?: string | null;
}

export interface Pull {
  number: number;
  title: string;
  author: string | null;
  bot: boolean;
  draft?: boolean;
  url?: string | null;
  updated_at?: string | null;
}

export interface RepoPayload {
  monitor: string;
  host: string;
  repo: string;
  name: string;
  path: string;
  full_name: string | null;
  html_url: string | null;
  status: string;
  version: string | null;
  local: {
    branch?: string | null;
    upstream?: string | null;
    ahead?: number;
    behind?: number;
    dirty?: boolean;
    dirty_count?: number;
    tag?: string | null;
    commits_since_tag?: number | null;
    last_commit?: { sha: string; subject: string; date: string } | null;
    coverage?: number | null;
  };
  remote: {
    available?: boolean;
    stars?: number;
    forks?: number;
    open_issues?: number;
    open_prs?: number;
    user_prs?: number;
    bot_prs?: number;
    dependabot_prs?: number;
    pulls?: Pull[];
    latest_release?: { tag: string; published_at: string; url: string } | null;
    unreleased_commits?: number | null;
    workflows?: Workflow[];
  };
  ci: { total: number; ok: number; failed: number; running: number };
  stars: number | null;
  stars_delta: number | null;
  installs: Installs | null;
  cmd_topic: string;
  updated_at: string;
}

export interface Installs {
  // Installs counted by the Home Assistant analytics (opt-in users only).
  total: number;
  // Extrapolated installs (total x factor); absent with daemons older than 0.6.
  estimated?: number;
  factor?: number;
  versions: Record<string, number>;
}

export interface CardConfig {
  type: string;
  title?: string;
  host?: string;
  // Repositories to display, in that order ("<host>/<repo>" or just "<repo>"); empty means all of them.
  repos?: string[];
  sort?: SortMode;
  show_ok?: boolean;
  expand_problems?: boolean;
  compact?: boolean;
  show_version?: boolean;
  show_ci?: boolean;
  show_coverage?: boolean;
  show_stars?: boolean;
  show_installs?: boolean;
}

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

export interface Hass {
  states: Record<string, HassEntity>;
  locale?: { language: string };
  language?: string;
  callService(domain: string, service: string, data: Record<string, unknown>): Promise<unknown>;
  callWS?<T>(message: Record<string, unknown>): Promise<T>;
}

/** Reject a sort order the card does not know, for configurations written in YAML. */
export function assertSort(sort: unknown): void {
  if (sort !== undefined && !SORTS.includes(sort as SortMode)) throw new Error(`sort: ${SORTS.join(" | ")}`);
}

/**
 * Open pull requests split between people and automations. Falls back to the Dependabot
 * count alone when the daemon is older than this card.
 */
export function pullCounts(remote: RepoPayload["remote"] | undefined): { total: number; user: number; bot: number } {
  const total = remote?.open_prs ?? 0;
  const bot = remote?.bot_prs ?? remote?.dependabot_prs ?? 0;
  return { total, bot, user: remote?.user_prs ?? Math.max(total - bot, 0) };
}

/** Commits on the default branch since the last release; -1 when it cannot be known. */
export function unreleasedCount(data: RepoPayload): number {
  return data.remote?.unreleased_commits ?? data.local?.commits_since_tag ?? -1;
}

/** Stable identifier of a repository inside the card configuration. */
export function repoKey(data: { host: string; repo: string }): string {
  return `${data.host}/${data.repo}`;
}

/** Position of a repository in the configured list, or -1 when it is not listed. */
export function repoRank(data: { host: string; repo: string }, selection: string[]): number {
  const full = selection.indexOf(repoKey(data));
  return full >= 0 ? full : selection.indexOf(data.repo);
}
