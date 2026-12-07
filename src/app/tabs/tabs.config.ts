export const TAB_PATHS = ['party', 'character', 'inventory', 'dice'] as const;

export type TabPath = (typeof TAB_PATHS)[number];
