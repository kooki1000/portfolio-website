import type { PopupPicture } from '../lib/popups';
import climb from '../assets/projects/code-climb.jpg';
import ringtype from '../assets/projects/ringtype.png';
import memory from '../assets/projects/memory-server.png';

/** Each screenshot, and the part of it to keep where it is cropped. */
export const PROJECT_PICTURES: Record<PopupPicture, { src: ImageMetadata; focus: string }> = {
  ringtype: { src: ringtype, focus: '50% 50%' },
  'memory-server': { src: memory, focus: '50% 0' },
  'code-climb': { src: climb, focus: '50% 45%' },
};
