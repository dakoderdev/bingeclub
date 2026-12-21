import "server-only";
import { unstable_cache } from "next/cache";
import { featuredShows, textlessBackdrop } from "../tmdb/client";

const DAY = 24 * 60 * 60;

// Saved per day, so the choice holds even when TMDB's rankings move. Errors are not saved.
const backdropForDay = unstable_cache(
  async (day: number, page: "login" | "signup") => {
    const shows = await featuredShows();
    if (shows.length === 0) return null;
    // Sign up starts halfway down the list, so the two pages differ.
    const offset = page === "signup" ? Math.floor(shows.length / 2) : 0;
    const show = shows[(day + offset) % shows.length];
    const path = (await textlessBackdrop(show.id)) ?? show.backdrop_path;
    return path ? { name: show.name, year: show.first_air_date?.slice(0, 4), src: `https://image.tmdb.org/t/p/original${path}` } : null;
  },
  ["backdrop-of-the-day", "acclaimed"],
  { revalidate: DAY },
);

/** Today's featured show (days change at midnight UTC) and its wide image, or null when TMDB has none or can't be reached. */
export async function dailyBackdrop(page: "login" | "signup") {
  try {
    return await backdropForDay(Math.floor(Date.now() / (DAY * 1000)), page);
  } catch (error) {
    console.error(error);
    return null;
  }
}
