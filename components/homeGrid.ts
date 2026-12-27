/** The home page's poster grid. Wide screens set their own column count. */
export const HOME_GRID = "grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 sm:gap-x-3";

export const HOME_POSTER = "relative block aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:z-20 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10 hover:before:ring-white/20 before:transition-shadow focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/** One show in the ranked row: two, three or five to a screen. */
export const RANKED_ITEM = "w-[44%] shrink-0 sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/5)]";
