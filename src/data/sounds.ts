export interface Sound {
  id: string;
  title: string;
  problem: string; // explicação em português
  tip: string; // como produzir o som
  pairs: [string, string][]; // pares mínimos (certo × erro típico)
  words: string[];
  sentences: string[];
}

export const SOUNDS: Sound[] = [
  {
    id: "epenthesis",
    title: "Vogal extra no fim das palavras",
    problem: "Brasileiros tendem a acrescentar um \"i\" depois da consoante final: \"big\" vira \"bigui\".",
    tip: "Pare na consoante. Feche a boca ou encoste a língua e não solte vogal nenhuma depois.",
    pairs: [
      ["big", "biggie"],
      ["job", "jobby"],
      ["dog", "doggie"],
      ["club", "clubby"],
    ],
    words: ["big", "job", "Facebook", "laptop", "web", "chat", "risk", "deadline", "budget", "plug"],
    sentences: [
      "I have a big job at a web company.",
      "The deadline for the budget is next week.",
      "Check the chat on your laptop.",
    ],
  },
  {
    id: "vowels",
    title: "Vogais curtas e longas",
    problem: "O português não distingue vogal curta de longa, então ship e sheep soam iguais.",
    tip: "Na vogal curta (/ɪ/, /ʊ/), relaxe a boca e encurte o som. Na longa (/iː/, /uː/), estique e tensione.",
    pairs: [
      ["ship", "sheep"],
      ["live", "leave"],
      ["full", "fool"],
      ["sit", "seat"],
    ],
    words: ["ship", "sheep", "live", "leave", "full", "fool", "sit", "seat", "pull", "pool"],
    sentences: [
      "Please sit in this seat.",
      "I live here, but I will leave next week.",
      "The pool is full of people.",
    ],
  },
  {
    id: "td-i",
    title: "T e D antes de \"i\"",
    problem: "Por influência do português, \"today\" sai como \"tchoday\" e \"study\" como \"stadji\".",
    tip: "Toque a ponta da língua atrás dos dentes de cima e solte o T ou D limpo, sem chiado.",
    pairs: [
      ["team", "cheam"],
      ["deal", "jeal"],
      ["tip", "chip"],
      ["dip", "jip"],
    ],
    words: ["today", "study", "different", "ticket", "team", "deal", "city", "daily", "tip", "credit"],
    sentences: [
      "Today the team will study a different deal.",
      "The city sends a daily ticket report.",
      "Use your credit card for the tip.",
    ],
  },
  {
    id: "ed",
    title: "Terminação -ed",
    problem: "Brasileiros pronunciam -ed sempre como sílaba extra: \"worked\" vira \"worki-ed\".",
    tip: "Depois de som surdo, -ed soa como /t/ (worked). Depois de som sonoro, como /d/ (planned). Só vira sílaba depois de t ou d (needed, started).",
    pairs: [
      ["worked", "work-ed"],
      ["planned", "plan-ed"],
      ["asked", "ask-ed"],
      ["needed", "need"],
    ],
    words: ["worked", "planned", "asked", "finished", "called", "needed", "started", "helped", "changed", "decided"],
    sentences: [
      "I worked late and finished the report.",
      "We planned the meeting and called the client.",
      "She started early because we needed the data.",
    ],
  },
  {
    id: "th",
    title: "TH",
    problem: "O português não tem os sons de TH, então \"three\" vira \"free\" ou \"tree\".",
    tip: "Coloque a ponta da língua entre os dentes e sopre. Sem voz em think; com voz em this.",
    pairs: [
      ["three", "tree"],
      ["think", "fink"],
      ["they", "day"],
      ["thank", "tank"],
    ],
    words: ["think", "three", "thank", "thing", "month", "this", "that", "they", "other", "together"],
    sentences: [
      "I think there are three things to discuss.",
      "Thank you for this month's report.",
      "They worked together on the other project.",
    ],
  },
  {
    id: "nasal",
    title: "Nasal final",
    problem: "Em português, m e n no fim da palavra viram nasalização da vogal: \"team\" soa como \"tim\".",
    tip: "Feche os lábios no M final e encoste a língua no céu da boca no N final, e segure o som por um instante.",
    pairs: [
      ["team", "tee"],
      ["plan", "pla"],
      ["done", "duh"],
      ["seem", "see"],
    ],
    words: ["team", "plan", "done", "seem", "problem", "system", "open", "begin", "room", "between"],
    sentences: [
      "The team has a plan for the new system.",
      "It seems the problem is done.",
      "Open the room between the meetings.",
    ],
  },
  {
    id: "stress",
    title: "Acento das palavras e entonação",
    problem: "Acentuar a sílaba errada atrapalha mais a compreensão do que um som trocado.",
    tip: "Marque a sílaba forte e deixe as outras fracas. Em pergunta de sim ou não, a voz sobe no fim.",
    pairs: [
      ["deVELop", "DEvelop"],
      ["COMfortable", "comforTAble"],
      ["eCOnomy", "ecoNOmy"],
      ["PREsent (noun)", "preSENT (verb)"],
    ],
    words: ["develop", "comfortable", "economy", "photography", "colleague", "analysis", "available", "determine", "hotel", "event"],
    sentences: [
      "Are you available for a meeting?",
      "We need to develop a better analysis.",
      "My colleague is comfortable with the economy report.",
    ],
  },
];
