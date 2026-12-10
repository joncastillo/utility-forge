// Extra spoken lines for tools/gen-voice.mjs, beyond the lesson cards: the adventure's dialogue and the
// library's articles (one line per section, ids article-<articleId>-<n>), and the corner cameos' shouts.
import { adventureLines } from './adventures.js';
import { articleLines } from './articles.js';
import { cameoLines } from './cameos.js';

export const VOICE_LINES = [...adventureLines(), ...articleLines(), ...cameoLines()];
