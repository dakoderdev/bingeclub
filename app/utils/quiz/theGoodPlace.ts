import type { QuizQuestion } from ".";

const WHICH_EPISODE = { en: "Which episode is this from?", es: "¿De qué episodio es esta escena?" };

/** The right answer always comes first. The openers are asked in this order; the rest are drawn at random.
 * Saved scores point at ids and option positions, so don't rename a question or reorder its options. */
export const theGoodPlace: QuizQuestion[] = [
  {
    id: "pride", level: "opener", season: 2,
    image: "/pNpSQ9Lrgomk8uvkadnv0eQBohm.jpg",
    en: { prompt: "Whose turn at figuring out the truth hurts Michael's pride the most?", options: ["Jason", "Tahani", "Chidi", "Eleanor"] },
    es: { prompt: "¿Quién hiere más el orgullo de Michael al descubrir la verdad?", options: ["Jason", "Tahani", "Chidi", "Eleanor"] },
  },
  {
    id: "robbery", level: "opener", season: 1,
    image: "/6hJaykJHAAfrIp06OiJ2Bo4AKOQ.jpg",
    en: { prompt: "Who was Jason's partner in the robbery that killed him?", options: ["Pillboi", "Donkey Doug", "Lil Gator", "Big Swamp"] },
    es: { prompt: "¿Quién era el cómplice de Jason en el robo en el que murió?", options: ["Pillboi", "Donkey Doug", "Lil Gator", "Big Swamp"] },
  },
  {
    id: "dance-crew", level: "opener", season: 2,
    image: "/dOkLVsAdlvt4f8uGiocsdvdAxAK.jpg",
    en: { prompt: "How many people are in Jason's dance crew?", options: ["60", "16", "40", "85"] },
    es: { prompt: "¿Cuántas personas hay en el grupo de baile de Jason?", options: ["60", "16", "40", "85"] },
  },
  {
    id: "years", level: "medium", season: 3,
    image: "/cegaBzWBAK7OiTkLZQFn8LzA2eC.jpg",
    en: { prompt: "When the gang finds out, how long has it been since anyone got into the Good Place?", options: ["521 years", "302 years", "700 years", "1,000 years"] },
    es: { prompt: "Cuando el grupo se entera, ¿cuánto hace que nadie entra al Lugar Bueno?", options: ["521 años", "302 años", "700 años", "1000 años"] },
  },
  {
    id: "attempts", level: "medium", season: 2,
    image: "/rerdpCR9PCOXomyCCvbyuYfyJKx.jpg",
    en: { prompt: "Tahani asks how many attempts there have been. What does Michael say?", options: ["802", "799", "812", "822"] },
    es: { prompt: "Tahani pregunta cuántos intentos ha habido. ¿Qué responde Michael?", options: ["802", "799", "812", "822"] },
  },
  {
    id: "dress", level: "medium", season: 1,
    image: "/tQsZEsJBBwea3qBxAYXbRlj30gW.jpg",
    en: { prompt: "Which of Eleanor's roommates went viral as “The Dress Bitch”?", options: ["Madison", "Brittany", "Elena", "Diana"] },
    es: { prompt: "¿Qué compañera de casa de Eleanor se hizo viral como “The Dress Bitch”?", options: ["Madison", "Brittany", "Elena", "Diana"] },
  },
  {
    id: "cactus", level: "medium", season: 1,
    image: "/xmorHu3gE1kypqh16ZaKVXmcftd.jpg",
    en: { prompt: "What does a freshly rebooted Janet keep handing Michael instead of Eleanor's file?", options: ["A cactus", "A plunger", "A glowing cube", "A bowl of soup"] },
    es: { prompt: "¿Qué le da Janet a Michael una y otra vez, recién reiniciada, en lugar del archivo de Eleanor?", options: ["Un cactus", "Un destapacaños", "Un cubo de luz", "Un plato de sopa"] },
  },
  {
    id: "truck", level: "medium", season: 1,
    image: "/3KckqungnVt4IOSG2VZAldahzBx.jpg",
    en: { prompt: "What was the truck that killed Eleanor advertising?", options: ["Erectile dysfunction pills", "Hair loss pills", "Frozen shrimp", "A personal injury lawyer"] },
    es: { prompt: "¿Qué anunciaba el camión que mató a Eleanor?", options: ["Pastillas para la disfunción eréctil", "Pastillas para la calvicie", "Camarones congelados", "Un abogado de accidentes"] },
  },
  {
    id: "wings", level: "medium", season: 2,
    image: "/31N0SpfWWVpGH08veYfZHfPnYv5.jpg",
    en: { prompt: "What's the name of Jason's beloved wing place?", options: ["Stupid Nick's Wing Dump", "Dirty Dan's Wing Pit", "Big Randy's Wing Shack", "Crazy Carl's Wing Barn"] },
    es: { prompt: "¿Cómo se llama el local de alitas que Jason adora?", options: ["Stupid Nick's Wing Dump", "Dirty Dan's Wing Pit", "Big Randy's Wing Shack", "Crazy Carl's Wing Barn"] },
  },
  {
    id: "bearimy", level: "medium", season: 3,
    image: "/ptPi80i5BW9jFP8Kn8pF9QUOu8.jpg",
    en: { prompt: "In Jeremy Bearimy, the dot over the “i” is Tuesdays, never and which month?", options: ["July", "January", "October", "February"] },
    es: { prompt: "En Jeremy Bearimy, el punto de la “i” son los martes, nunca y ¿qué mes?", options: ["Julio", "Enero", "Octubre", "Febrero"] },
  },
  {
    id: "chili", level: "medium", season: 3,
    image: "/4AQJAD1OZP7HCys19QuSnm5FwLG.jpg",
    en: { prompt: "What does Chidi put in his chili during his breakdown?", options: ["Peeps and M&M's", "Gummy bears and Skittles", "Marshmallows and Oreos", "Pepper and M&M's"] },
    es: { prompt: "¿Qué le pone Chidi a su chili durante su crisis?", options: ["Peeps y M&M's", "Ositos de goma y Skittles", "Malvaviscos y Oreos", "Pepper y M&M's"] },
  },
  {
    id: "squid", level: "medium", season: 4,
    image: "/ehWDp6WVNVaXl2adU3rFvAEihKI.jpg",
    en: { prompt: "What is Michael under his human suit?", options: ["A giant fire squid", "A giant lava slug", "A giant acid spider", "A giant smoke snake"] },
    es: { prompt: "¿Qué es Michael debajo de su traje humano?", options: ["Un calamar de fuego gigante", "Una babosa de lava gigante", "Una araña de ácido gigante", "Una serpiente de humo gigante"] },
  },
  still("still-rhonda", 2, "/65OISbQTFuS9C5tJmhXrwqMiE6N.jpg", ["Rhonda, Diana, Jake, and Trent", "The Burrito", "Best Self", "Somewhere Else"]),
  still("still-chili", 3, "/7SUvvfW1H6mH6we7gqDaBOJ0HcS.jpg", ["Jeremy Bearimy", "The Brainy Bunch", "The Snowplow", "The Ballad of Donkey Doug"]),
  still("still-trolley", 2, "/tJmk2mMaqgM4amvCYkqFtEFPl3o.jpg", ["The Trolley Problem", "Existential Crisis", "Janet and Michael", "Team Cockroach"]),
  still("still-champagne", 2, "/eDQAIOmfqorrYBg7cs4DXwWQHoK.jpg", ["Derek", "Leap to Faith", "Best Self", "Existential Crisis"]),
  {
    id: "twist", level: "fandom", season: 1,
    image: "/3oFLBx4ERF9cBSYTo4wcVYmJwIz.jpg",
    en: { prompt: "Which two actors knew the season 1 twist from the start?", options: ["Kristen Bell and Ted Danson", "Ted Danson and D'Arcy Carden", "Kristen Bell and William Jackson Harper", "Ted Danson and Marc Evan Jackson"] },
    es: { prompt: "¿Qué dos actores sabían el giro de la temporada 1 desde el principio?", options: ["Kristen Bell y Ted Danson", "Ted Danson y D'Arcy Carden", "Kristen Bell y William Jackson Harper", "Ted Danson y Marc Evan Jackson"] },
  },
  {
    id: "janet-actress", level: "fandom", season: 1,
    image: "/2AAhmoGYcJ6ZkVllUAdGmYHmUMo.jpg",
    en: { prompt: "What's the name of the actress who plays Janet?", options: ["D'Arcy Carden", "Maribeth Monroe", "Tiya Sircar", "Kirby Howell-Baptiste"] },
    es: { prompt: "¿Cómo se llama la actriz que interpreta a Janet?", options: ["D'Arcy Carden", "Maribeth Monroe", "Tiya Sircar", "Kirby Howell-Baptiste"] },
  },
  {
    id: "first-job", level: "fandom", season: 1,
    image: "/1VmkQpM81dzwg0xOQBjKd3JUwEA.jpg",
    en: { prompt: "Who had never had an acting job before this show?", options: ["Jameela Jamil", "Manny Jacinto", "William Jackson Harper", "D'Arcy Carden"] },
    es: { prompt: "¿Quién no había tenido ningún trabajo de actuación antes de esta serie?", options: ["Jameela Jamil", "Manny Jacinto", "William Jackson Harper", "D'Arcy Carden"] },
  },
  {
    id: "mose", level: "fandom", season: 1,
    image: "/vL9VSJEor1AEVwcAeKYnvnZdXMF.jpg", portrait: true,
    en: { prompt: "The show's creator, Michael Schur, also played a character on The Office. Which one?", options: ["Mose Schrute", "Todd Packer", "Creed Bratton", "Roy Anderson"] },
    es: { prompt: "El creador de la serie, Michael Schur, también actuó en The Office. ¿A quién interpretó?", options: ["Mose Schrute", "Todd Packer", "Creed Bratton", "Roy Anderson"] },
  },
  {
    id: "last-words", level: "hard", season: 4,
    image: "/iiga2hBupbXeebw57DsX7I4LgUR.jpg",
    en: { prompt: "What are the last words of the show?", options: ["“Take it sleazy”", "“Everything is fine”", "“Holy forking shirt”", "“See you in the next one”"] },
    es: { prompt: "¿Cuáles son las últimas palabras de la serie?", options: ["“Take it sleazy”", "“Everything is fine”", "“Holy forking shirt”", "“See you in the next one”"] },
  },
  {
    id: "note", level: "hard", season: 1,
    image: "/5Ilk9kRMZt9fJB0GQgvdKpPq4jI.jpg",
    en: { prompt: "Which book does Eleanor tear a page from to write herself a note?", options: ["What We Owe to Each Other", "Nicomachean Ethics", "Critique of Pure Reason", "Being and Nothingness"] },
    es: { prompt: "¿De qué libro arranca Eleanor una página para dejarse una nota?", options: ["Lo que nos debemos unos a otros", "Ética a Nicómaco", "Crítica de la razón pura", "El ser y la nada"] },
  },
  {
    id: "doug", level: "hard", season: 1,
    image: "/AbfEipJlnUA17AJUpidMkAZGW9t.jpg",
    en: { prompt: "How much of the afterlife did Doug Forcett guess right?", options: ["92%", "89%", "91%", "79%"] },
    es: { prompt: "¿Qué porcentaje del más allá adivinó Doug Forcett?", options: ["92%", "89%", "91%", "79%"] },
  },
  {
    id: "hot-sauce", level: "hard", season: 2,
    image: "/43dFDYiPXvyxGzjDreYf62i6h9F.jpg",
    en: { prompt: "What does the Judge use as hot sauce in “The Burrito”?", options: ["The concept of envy", "The concept of passion", "The concept of rage", "The concept of jealousy"] },
    es: { prompt: "¿Qué usa la Jueza como salsa picante en “The Burrito”?", options: ["El concepto de la envidia", "El concepto de la pasión", "El concepto de la ira", "El concepto de los celos"] },
  },
  {
    id: "patricia", level: "hard", season: 3,
    image: "/zdAb4qbhYPUlvytfgrCz99Zgxfb.jpg",
    en: { prompt: "What's the name of the girl Eleanor's mom is helping raise in her new life?", options: ["Patricia", "Pamela", "Paige", "Priscilla"] },
    es: { prompt: "¿Cómo se llama la niña que la mamá de Eleanor ayuda a criar en su nueva vida?", options: ["Patricia", "Pamela", "Paige", "Priscilla"] },
  },
  {
    id: "podcast", level: "hard", season: 1,
    image: "/40JOgMD6JTSP3ohjg9L4mSkIOOY.jpg",
    en: { prompt: "Which cast member hosts the show's official podcast?", options: ["Marc Evan Jackson (Shawn)", "D'Arcy Carden (Janet)", "Manny Jacinto (Jason)", "Maribeth Monroe (Mindy)"] },
    es: { prompt: "¿Quién del elenco conduce el pódcast oficial de la serie?", options: ["Marc Evan Jackson (Shawn)", "D'Arcy Carden (Janet)", "Manny Jacinto (Jason)", "Maribeth Monroe (Mindy)"] },
  },
];

/** A frame from TMDB, with four episodes of the same season to choose from. */
function still(id: string, season: number, path: string, options: string[]): QuizQuestion {
  return { id, level: "still", season, image: path, en: { prompt: WHICH_EPISODE.en, options }, es: { prompt: WHICH_EPISODE.es, options } };
}
