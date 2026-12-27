/**
 * Lines a row's edges up with the page: posters scroll out to the screen edge but rest inside the gutter.
 * Kept out of the client row component so server components get the string, not a client reference.
 */
export const ROW_GUTTER = "px-4 sm:px-12 md:px-17";

/** The profile's narrow centred column. Its rows still reach the screen edge on small screens, and stay in the column on wide ones. */
export const PROFILE_COLUMN = "mx-auto w-full max-w-[80.5rem] md:px-17";
export const PROFILE_GUTTER = "px-4 sm:px-12 md:px-0";
