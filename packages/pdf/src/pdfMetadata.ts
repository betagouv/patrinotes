// Accessibilité (RGAA) : métadonnées des PDF générés (titre, auteur, sujet, langue).
// Les documents ne reçoivent que le HTML (éventuellement retouché dans l'éditeur) et le service :
// à défaut de valeurs explicites, le titre et le rédacteur sont relus dans ce HTML.

/** Props de métadonnées acceptées par `<Document>` de @react-pdf/renderer. */
export type PdfMetadata = {
  title: string;
  author?: string;
  subject?: string;
  creator: string;
  producer: string;
  language: string;
};

/** Métadonnées que l'appelant peut fournir explicitement (sinon déduites du HTML). */
export type PdfMetadataOverrides = {
  /** Titre lisible du document (affiché par le lecteur PDF à la place du nom de fichier). */
  title?: string;
  /** Rédacteur et/ou service. */
  author?: string;
  subject?: string;
};

export const PDF_CREATOR = "Patrinotes";
export const PDF_LANGUAGE = "fr";

const decodeEntities = (text: string) =>
  text
    .replace(/&nbsp;/g, " ")
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, "&");

/** Texte brut d'un fragment HTML, espaces normalisés. */
export const htmlToText = (html: string) =>
  decodeEntities(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " "))
    .replace(/[ \t\r]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();

const firstMatch = (html: string, regex: RegExp) => {
  const match = html.match(regex);
  return match?.[1] ? htmlToText(match[1]).replace(/\s+/g, " ").trim() : "";
};

const joinAuthor = (redacteur: string, serviceName?: string | null) =>
  [redacteur, serviceName?.trim()].filter(Boolean).join(", ") || undefined;

/** Constat d'état : titre « Constat d'état – <édifice> » lu dans le h1 du document. */
export const getStateReportPdfMetadata = (
  htmlString: string,
  service: { name?: string | null } | undefined,
  overrides: PdfMetadataOverrides = {},
): PdfMetadata => {
  // h1 : « Constat d'état du monument historique<br/><b>Édifice</b> »
  const h1 = htmlString.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "";
  const h1Lines = htmlToText(h1)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const edifice = h1Lines.length > 1 ? h1Lines.slice(1).join(" ") : "";
  const title = overrides.title || (edifice ? `Constat d'état – ${edifice}` : "Constat d'état");

  const redacteur = firstMatch(
    htmlString,
    /Constat dressé par\s*(?:<[^>]+>\s*)*<(?:b|strong)>([\s\S]*?)<\/(?:b|strong)>/i,
  );

  return {
    title,
    author: overrides.author || joinAuthor(redacteur, service?.name),
    subject:
      overrides.subject ||
      (edifice ? `Constat d'état du monument historique ${edifice}` : "Constat d'état du monument historique"),
    creator: PDF_CREATOR,
    producer: PDF_CREATOR,
    language: PDF_LANGUAGE,
  };
};

/** Compte-rendu : titre « Compte-rendu – <objet de la demande> ». */
export const getReportPdfMetadata = (
  htmlString: string,
  service: { name?: string | null } | undefined,
  overrides: PdfMetadataOverrides = {},
): PdfMetadata => {
  const objet = firstMatch(htmlString, /Objet de la demande\s*:\s*([\s\S]*?)<\/(?:strong|b|p)>/i);
  const demandeur = firstMatch(htmlString, /Demandeur\s*:\s*([\s\S]*?)<br\s*\/?>/i);
  const redacteur = firstMatch(htmlString, /Votre interlocuteur\s*:\s*([\s\S]*?)<\/(?:strong|b)>/i);

  const title =
    overrides.title || (objet ? `Compte-rendu – ${objet}` : demandeur ? `Compte-rendu – ${demandeur}` : "Compte-rendu");

  return {
    title,
    author: overrides.author || joinAuthor(redacteur, service?.name),
    subject: overrides.subject || ["Compte-rendu de rendez-vous", service?.name?.trim()].filter(Boolean).join(" – "),
    creator: PDF_CREATOR,
    producer: PDF_CREATOR,
    language: PDF_LANGUAGE,
  };
};

/** Coordonnées « lat,lng » (WGS 84) mises en forme pour une lecture humaine, ou null. */
export const formatCoordinates = (coordonnees: string | null | undefined) => {
  if (!coordonnees) return null;
  const [lat, lng] = coordonnees.split(",").map((part) => Number(part.trim()));
  if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const fmt = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 6 });
  return `latitude ${fmt(lat)}, longitude ${fmt(lng)}`;
};
