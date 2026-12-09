// Extra spoken lines for tools/gen-voice.mjs, beyond the lesson cards: the adventure's dialogue and the
// library's articles (one line per section, ids article-<articleId>-<n>).
import { adventureLines } from './adventures.js';
import { articleLines } from './articles.js';

export const VOICE_LINES = [...adventureLines(), ...articleLines()];
