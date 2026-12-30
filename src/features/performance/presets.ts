import type { AccountSummary, Instance, Profile, Settings } from "../../api";
import type { GpuAdapter } from "../../bindings/GpuAdapter";
import type { Gpu } from "../../bindings/Gpu";
import type { PresetRooms } from "../../bindings/PresetRooms";
import type { RenderFlags } from "../../bindings/RenderFlags";
import { isMac } from "../../app/platform";
import { fmtList, t, type Key } from "../../i18n";
import { accountName } from "../accounts/shared";

export const FACTS_SHOWN = 3;

const mac = isMac();
const maxFps = mac ? 5 : 10;
const balancedFps = mac ? 15 : 30;
const noThrottle = { mb: 0, cpuCap: 10 };
const lightest: RenderFlags = {
  msaa: "x1",
  texture: "lowest",
  mode: "default",
  graySky: false,
  noGrass: true,
  lowestFrm: true,
  pauseVoxelizer: false,
};
const normalWindows = { tinyOnLaunch: false, microWidth: 320, microHeight: 240, fairCap: false };

export type Preset = { id: string; label: Key; tag: Key; facts: () => string[]; profile: Profile };

export const PRESETS: readonly Preset[] = [
  {
    id: "maxAlts",
    label: "performance.preset.maxAlts",
    tag: "performance.tagMaxAlts",
    facts: () => [
      t("dashboard.fps", { fps: maxFps }),
      t("settings.lowGraphics"),
      ...(mac ? [] : [t("performance.tinyOnLaunch")]),
      t("settings.minimize"),
      ...(mac ? [] : [t("performance.factFair", { n: 25 })]),
      t("performance.factMainAccount"),
      t("performance.factBootstrapper"),
      t("performance.factAfk"),
      t("performance.factNextLaunch"),
    ],
    profile: {
      fpsCap: maxFps,
      lowGraphics: true,
      lighterRendering: true,
      renderFlags: { ...lightest, graySky: true, pauseVoxelizer: true },
      minimizeOnLaunch: true,
      tinyOnLaunch: !mac,
      microWidth: mac ? 800 : 240,
      microHeight: mac ? 604 : 180,
      trimEveryMin: mac ? 0 : 15,
      autoSpread: !mac,
      fairCap: !mac,
      adaptive: { enabled: true, background: { cpuCap: 25, eco: true, trimEveryMin: null, affinity: null } },
      previewFps: mac ? 0 : 5,
    },
  },
  {
    id: "balanced",
    label: "performance.preset.balanced",
    tag: "performance.tagBalanced",
    facts: () => [
      t("dashboard.fps", { fps: balancedFps }),
      t("settings.lowGraphics"),
      t("performance.factOnScreen"),
      ...(mac ? [] : [t("performance.factBg", { n: 50 })]),
    ],
    profile: {
      fpsCap: balancedFps,
      lowGraphics: true,
      lighterRendering: true,
      renderFlags: lightest,
      minimizeOnLaunch: false,
      ...normalWindows,
      trimEveryMin: mac ? 0 : 30,
      autoSpread: !mac,
      adaptive: { enabled: true, background: { cpuCap: 50, eco: true, trimEveryMin: null, affinity: null } },
      previewFps: mac ? 1 : 15,
    },
  },
  {
    id: "defaults",
    label: "performance.preset.defaults",
    tag: "performance.tagDefaults",
    facts: () => [
      t("performance.factNoFps"),
      t("performance.factOwnGraphics"),
      t("performance.factOnScreen"),
      t("performance.factNoCpu"),
    ],
    profile: {
      fpsCap: 0,
      lowGraphics: false,
      lighterRendering: false,
      minimizeOnLaunch: false,
      ...normalWindows,
      memRestartMb: 0,
      memThrottle: noThrottle,
      trimEveryMin: 0,
      autoSpread: false,
      adaptive: { enabled: false, background: { cpuCap: 25, eco: true, trimEveryMin: null, affinity: null } },
      previewFps: 15,
    },
  },
];

export function recommend(rooms: PresetRooms, want: number, integrated: boolean): keyof PresetRooms {
  if (!integrated && rooms.defaults >= want) return "defaults";
  return rooms.balanced >= want ? "balanced" : "maxAlts";
}

export type ProfileKey = Exclude<keyof Profile, "previewFps">;

export const LABELS: Record<ProfileKey, Key> = {
  fpsCap: "settings.fpsCap",
  lowGraphics: "settings.lowGraphics",
  lighterRendering: "settings.lighterRendering",
  renderFlags: "performance.graphicsTitle",
  minimizeOnLaunch: "settings.minimize",
  muteOnLaunch: "performance.muteOnLaunch",
  microWidth: "performance.tinyWidth",
  microHeight: "performance.tinyHeight",
  tinyOnLaunch: "performance.tinyOnLaunch",
  memRestartMb: "settings.memRestart",
  memThrottle: "settings.memThrottle",
  trimEveryMin: "settings.trim",
  autoSpread: "settings.spread",
  fairCap: "settings.fairCap",
  adaptive: "settings.adaptive",
  gpu: "settings.gpu",
};

export const GPU_LABEL = {
  auto: "performance.gpuAuto",
  powerSaving: "performance.gpuPowerSaving",
  highPerformance: "performance.gpuHighPerformance",
} as const satisfies Record<Gpu, Key>;
export const KEYS = Object.keys(LABELS) as ProfileKey[];

export function gpuFact(i: Instance, adapters: readonly GpuAdapter[] | undefined) {
  if (!i.gpuAdapter || !adapters?.length) return null;
  const asked = i.gpu && adapters.find((a) => a.kind === i.gpu);
  const other = !!asked && asked.name !== i.gpuAdapter;
  return {
    label: i.gpuAdapter,
    tip: other ? t("dashboard.gpuOther", { gpu: t(GPU_LABEL[asked.kind]) }) : t("dashboard.gpuHint"),
    other,
  };
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const isApplied = (p: Profile, s: Settings) => KEYS.every((k) => p[k] == null || same(p[k], s[k]));

export const named = (p: Profile) => KEYS.some((k) => p[k] != null);

export const SHARED: readonly ProfileKey[] = ["memThrottle", "trimEveryMin", "autoSpread", "fairCap"];

export const perClient = (p: Profile): Profile =>
  Object.fromEntries(Object.entries(p).filter(([k]) => k !== "previewFps" && !SHARED.includes(k as ProfileKey)));

export const presetOf = (p: Profile) =>
  PRESETS.find((x) => KEYS.every((k) => k === "gpu" || same(perClient(x.profile)[k] ?? null, p[k] ?? null)));

export const ownCaps = (accounts: AccountSummary[]) =>
  fmtList(accounts.filter((a) => a.fpsCap).map((a) => `${accountName(a)} (${a.fpsCap})`));
