const VALID_TIERS = new Set(['low', 'medium', 'high']);

function normalizeTier(value) {
  if (typeof value !== 'string') return null;
  const tier = value.trim().toLowerCase();
  return VALID_TIERS.has(tier) ? tier : null;
}

function safeReadStorage(storage, key) {
  try {
    if (!storage) return null;
    const value = storage.getItem(key);
    return typeof value === 'string' ? value : null;
  } catch {
    return null;
  }
}

function getTierDefaults(tier) {
  switch (tier) {
    case 'low':
      return {
        tier,
        maxPixelRatio: 1,
        antialias: false,
        enablePostprocessing: false,
        bloom: null,
        starCount: 1800,
        particleMultiplier: 0.5,
      };
    case 'medium':
      return {
        tier,
        maxPixelRatio: 1.5,
        antialias: true,
        enablePostprocessing: true,
        bloom: { strength: 1.2, radius: 0.35, threshold: 0.87 },
        starCount: 3200,
        particleMultiplier: 0.72,
      };
    case 'high':
    default:
      return {
        tier: 'high',
        maxPixelRatio: 2,
        antialias: true,
        enablePostprocessing: true,
        bloom: { strength: 1.5, radius: 0.4, threshold: 0.85 },
        starCount: 5000,
        particleMultiplier: 1,
      };
  }
}

/**
 * 计算渲染质量档位（纯函数：不直接依赖 window/navigator，便于测试）。
 *
 * 规则（优先级从高到低）：
 * 1) URL 覆盖：?quality=low|medium|high
 * 2) localStorage 覆盖：key=orbita:quality
 * 3) prefers-reduced-motion：强制 low（更省电、更少动画）
 * 4) 自动判断：移动端默认 medium，低内存/低并发倾向 low
 */
export function getQualityProfile(input = {}) {
  const {
    urlSearch = '',
    storage = null,
    storageKey = 'orbita:quality',
    prefersReducedMotion = false,
    width = 1024,
    deviceMemory = null,
    hardwareConcurrency = null,
    pointerCoarse = false,
  } = input;

  const urlTier = normalizeTier(new URLSearchParams(urlSearch).get('quality'));
  const storageTier = normalizeTier(safeReadStorage(storage, storageKey));

  let tierSource = 'auto';
  let tier = null;

  if (urlTier) {
    tier = urlTier;
    tierSource = 'url';
  } else if (storageTier) {
    tier = storageTier;
    tierSource = 'storage';
  } else if (prefersReducedMotion) {
    tier = 'low';
    tierSource = 'reduced-motion';
  } else {
    const isSmallScreen = typeof width === 'number' && width <= 768;
    const isMobileLike = Boolean(pointerCoarse) || isSmallScreen;

    const mem = typeof deviceMemory === 'number' ? deviceMemory : null;
    const cores = typeof hardwareConcurrency === 'number' ? hardwareConcurrency : null;

    if ((mem !== null && mem <= 2) || (cores !== null && cores <= 4)) {
      tier = 'low';
    } else if (isMobileLike || (mem !== null && mem <= 4) || (cores !== null && cores <= 6)) {
      tier = 'medium';
    } else {
      tier = 'high';
    }
  }

  return {
    ...getTierDefaults(tier),
    tierSource,
    prefersReducedMotion: Boolean(prefersReducedMotion),
    storageKey,
  };
}

export function getQualityProfileFromBrowser() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pointerCoarse =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  const nav = typeof navigator !== 'undefined' ? navigator : {};

  return getQualityProfile({
    urlSearch: typeof window !== 'undefined' ? window.location.search : '',
    storage,
    prefersReducedMotion,
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    deviceMemory: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    hardwareConcurrency:
      typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    pointerCoarse,
  });
}

export function persistQualityOverride(tier, storage = null, storageKey = 'orbita:quality') {
  const normalized = normalizeTier(tier);
  if (!storage) return false;
  try {
    if (normalized) storage.setItem(storageKey, normalized);
    else storage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

