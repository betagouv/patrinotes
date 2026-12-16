export const EMPTY_JOB_CATEGORY = "Non renseigné";
export const OTHER_JOB_CATEGORY = "Autre";

// Categories shown on /stats, in display order
export const JOB_CATEGORIES = [
  "Architecte des bâtiments de France",
  "Technicien",
  "Secrétariat, assistants et gestionnaires",
  "Conservateur régional des monuments historiques",
  "Conservateur des antiquités et objets d'art",
  "Ingénieur des services culturels",
  "Instructeurs urbanisme / ADS",
  "Direction et administration",
  "Chargés de mission patrimoine",
  OTHER_JOB_CATEGORY,
] as const;

type JobCategory = (typeof JOB_CATEGORIES)[number];

// Test accounts, left out of the stats
const ignoredJobs = [/poinconneur des lilas/];

// Order matters: the first matching rule wins
// (e.g. "Technicien - instructeur" is a technicien, "Assistante ADS" an instructeur,
// "Ingénieur..., adjoint au chef de l'UDAP" an ingénieur, "Assistante UDAP 70/90" a secrétariat)
const rules: { category: JobCategory; pattern: RegExp }[] = [
  { category: "Technicien", pattern: /tscbf|\btbf\b|technicien/ },
  { category: "Instructeurs urbanisme / ADS", pattern: /instruct|urbanisme|\bads\b/ },
  {
    category: "Secrétariat, assistants et gestionnaires",
    pattern: /secretai|secretariat|^sa$|adjoint administratif|assistant|gestionnaire/,
  },
  { category: "Ingénieur des services culturels", pattern: /\biscp\b|ingenieu/ },
  { category: "Conservateur des antiquités et objets d'art", pattern: /antiquit|objets d'art|\bcaoa\b/ },
  { category: "Conservateur régional des monuments historiques", pattern: /conservat(eur|rice)|\bcrmh\b|\bcst\b/ },
  {
    category: "Direction et administration",
    pattern: /\bdrac\b|sdmhsp|expertise et des metiers|numeri|responsable|designer|developpeu|directeur|directrice/,
  },
  { category: "Chargés de mission patrimoine", pattern: /\bchargee? (de|des)\b|inspecteur/ },
  { category: "Architecte des bâtiments de France", pattern: /\babf\b|\barchitecte\b|\budap\b/ },
];

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’`]/g, "'")
    .toLowerCase()
    .trim();

/** Stats category of a job title, or null for a test account that must not be counted. */
export const getJobCategory = (job: string | null | undefined): JobCategory | typeof EMPTY_JOB_CATEGORY | null => {
  const normalized = normalize(job ?? "");
  if (!normalized || normalized === "non renseigne") return EMPTY_JOB_CATEGORY;
  if (ignoredJobs.some((pattern) => pattern.test(normalized))) return null;
  return rules.find((rule) => rule.pattern.test(normalized))?.category ?? OTHER_JOB_CATEGORY;
};
