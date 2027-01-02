/** The screenshots a project popup can show: files in src/assets/projects/. */
export const POPUP_PICTURES = ['ringtype', 'memory-server', 'code-climb'] as const;

export type PopupPicture = (typeof POPUP_PICTURES)[number];
