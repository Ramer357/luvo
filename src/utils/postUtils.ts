// Post utility functions

const SUPABASE_URL = 'https://dnypqbxkdjvxgnxykhia.supabase.co';

/**
 * Get avatar URL from avatar path
 */
export function getAvatarUrl(avatarPath: string | null): string {
  if (!avatarPath) return 'https://ui-avatars.com/api/?name=User';
  if (avatarPath.startsWith('http')) return avatarPath;
  return `${SUPABASE_URL}/storage/v1/object/public/avatars/${avatarPath}`;
}

/**
 * Format count for display (1000 -> 1K, 1000000 -> 1M)
 */
export function formatCount(n: number): string {
  if (n < 1000) return n.toString();
  if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
  return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
}

/**
 * Get time since date in human readable format
 */
export function timeSince(dateString: string): string {
  if (!dateString) return 'unknown date';

  const createdAt = new Date(dateString);
  if (isNaN(createdAt.getTime())) return 'invalid date';

  const now = new Date();
  const seconds = Math.floor((now.getTime() - createdAt.getTime()) / 1000);

  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
    { label: 'second', seconds: 1 },
  ];

  for (let interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count >= 1) {
      const plural = count > 1 ? 's' : '';
      return `${count} ${interval.label}${plural} ago`;
    }
  }

  return 'just now';
}

/**
 * Guess product type from title
 */
export function guessProductType(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('shoe') || t.includes('sneaker') || t.includes('boot') ||
      t.includes('air jordan') || t.includes('air force')) return 'shoes';
  if (t.includes('pant') || t.includes('jean') || t.includes('shorts') ||
      t.includes('skirt')) return 'bottom';
  if (t.includes('shirt') || t.includes('tee') || t.includes('top') ||
      t.includes('hoodie') || t.includes('jacket') ||
      t.includes('short-sleeved')) return 'top';
  return 'other';
}


export function guessType(title: string) {
  const t = title.toLowerCase();
  if (t.includes('shoe') || t.includes('sneaker') || t.includes('boot') || t.includes('air jordan') || t.includes('air force')) return 'shoes';
  if (t.includes('pant') || t.includes('jean') || t.includes('shorts') || t.includes('skirt')) return 'bottom';
  if (t.includes('shirt') || t.includes('tee') || t.includes('top') || t.includes('hoodie') || t.includes('jacket') || t.includes('short-sleeved')) return 'top';
  return 'other';
}

/**
 * Extract brand name from product link
 */
export function extractBrandFromLink(link: string): string {
  try {
    const url = new URL(link);
    const hostname = url.hostname;

    const brandMap: { [key: string]: string } = {
      'nike.com': 'Nike',
      'adidas.com': 'Adidas',
      'amazon.com': 'Amazon',
      'zara.com': 'Zara',
      'hm.com': 'H&M',
      'uniqlo.com': 'Uniqlo',
      'gap.com': 'Gap',
      'target.com': 'Target',
    };

    for (const [domain, brand] of Object.entries(brandMap || {})) {
      if (hostname.includes(domain)) return brand;
    }

    // Extract domain name as fallback
    const domainName = hostname.replace('www.', '').split('.')[0];
    return domainName.charAt(0).toUpperCase() + domainName.slice(1);
  } catch {
    return 'Shop';
  }
}

/**
 * Parse JSON array safely
 */
export function parseJsonArray<T = any>(value: any, fallback: T[] = []): T[] {
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Get color for product type
 */
export function getTypeColor(type: string): string {
  const colorMap: { [key: string]: string } = {
    'top': '#FF6B6B',
    'bottom': '#4ECDC4',
    'shoes': '#45B7D1',
    'other': '#FFA07A',
  };

  return colorMap[type.toLowerCase()] || 'rgba(106, 0, 205, 1)';
}

/**
 * Calculate dynamic offset based on username length
 */
export function calculateUsernameOffset(username: string): number {
  const baseOffset = 15;
  const maxOffset = 80;

  if (username.length <= 4) return maxOffset;
  if (username.length <= 8) return 30;
  if (username.length <= 12) return 20;
  if (username.length <= 16) return 10;
  return baseOffset;
}

/**
 * Generate random positions for reactions without overlap
 */
export function generateReactionPositions(
  count: number,
  containerSize: number,
  itemSize: number,
  minMargin: number
): { top: number; left: number }[] {
  const positions: { top: number; left: number }[] = [];
  const maxAttempts = 50;
  const seed = count * 42;

  for (let i = 0; i < count; i++) {
    let attempts = 0;
    let validPosition = false;

    while (!validPosition && attempts < maxAttempts) {
      const randomSeed = (seed + i + attempts) * 9301 + 49297;
      const random1 = (randomSeed % 233280) / 233280;
      const random2 = ((randomSeed * 2) % 233280) / 233280;

      const top = random1 * Math.max(containerSize - itemSize, 0);
      const left = random2 * Math.max(containerSize - itemSize, 0);

      const overlapping = positions.some(pos =>
        Math.abs(pos.top - top) < itemSize + minMargin &&
        Math.abs(pos.left - left) < itemSize + minMargin
      );

      if (!overlapping) {
        positions.push({ top, left });
        validPosition = true;
      }

      attempts++;
    }

    if (!validPosition) {
      positions.push({
        top: (i * (itemSize + 5)) % (containerSize - itemSize),
        left: (i * (itemSize + 8)) % (containerSize - itemSize),
      });
    }
  }

  return positions;
}

/**
 * Get random subset of array with deterministic shuffle
 */
export function getRandomSubset<T extends { userId: string }>(
  arr: T[],
  size: number
): T[] {
  if (arr.length <= size) return arr;

  const seed = arr.reduce((acc, item) => acc + item.userId.charCodeAt(0), 0);
  const shuffled = [...arr].sort((a, b) => {
    const hashA = (a.userId.charCodeAt(0) + seed) % 1000;
    const hashB = (b.userId.charCodeAt(0) + seed) % 1000;
    return hashA - hashB;
  });

  return shuffled.slice(0, size);
}
