import { Platform, Share } from 'react-native';

/** Opens the share sheet; on web without one, copies to the clipboard. Returns 'copied' when it fell back. */
export async function shareList(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (Platform.OS === 'web') {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (!nav?.share) {
      try { await nav?.clipboard?.writeText(text); return 'copied'; } catch { return 'failed'; }
    }
  }
  try { await Share.share({ message: text }); return 'shared'; } catch { return 'failed'; }
}
