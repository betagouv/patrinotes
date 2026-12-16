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

const toLine = (html: string) => htmlToText(html).replace(/\s+/g, " ").trim();

// Les extractions ci-dessous parcourent le HTML à la main plutôt qu'avec une regex du type
// `label\s*:\s*([\s\S]*?)<\/b>` : sur un HTML saisi par l'utilisateur, ces regex ont un coût
// polynomial (ReDoS). Chaque recherche ne fait ici qu'une passe linéaire.

/** Première occurrence de `pattern` (insensible à la casse) à partir de `from`. */
const findFrom = (text: string, pattern: RegExp, from: number) => {
  const regex = new RegExp(pattern.source, "gi");
  regex.lastIndex = from;
  return regex.exec(text);
};

const skipSpaces = (text: string, from: number) => {
  let i = from;
  while (i < text.length && /\s/.test(text[i]!)) i++;
  return i;
};

/** Texte entre « label : » et `end`, pour la première occurrence du libellé suivie de « : ». */
const labelledValue = (html: string, label: RegExp, end: RegExp) => {
  for (const match of html.matchAll(new RegExp(label.source, "gi"))) {
    const colon = skipSpaces(html, match.index + match[0].length);
    if (html[colon] !== ":") continue;
    const close = findFrom(html, end, colon + 1);
    return close ? toLine(html.slice(colon + 1, close.index)) : "";
  }
  return "";
};

const BOLD_OPEN = /^<(?:b|strong)>$/i;
const BOLD_CLOSE = /<\/(?:b|strong)>/;

/** Rédacteur du constat : texte en gras qui suit « Constat dressé par », après d'éventuelles balises. */
const stateReportRedacteur = (html: string) => {
  for (const match of html.matchAll(/Constat dressé par/gi)) {
    let i = skipSpaces(html, match.index + match[0].length);
    let contentStart = -1;
    // Suite de balises séparées par des espaces : on retient la dernière balise <b> ou <strong>.
    while (html[i] === "<") {
      const tagEnd = html.indexOf(">", i + 1);
      if (tagEnd === -1 || tagEnd === i + 1) break;
      if (BOLD_OPEN.test(html.slice(i, tagEnd + 1))) contentStart = tagEnd + 1;
      i = skipSpaces(html, tagEnd + 1);
    }
    if (contentStart === -1) continue;
    const close = findFrom(html, BOLD_CLOSE, contentStart);
    return close ? toLine(html.slice(contentStart, close.index)) : "";
  }
  return "";
};

/** Contenu du premier <h1>. */
const firstH1 = (html: string) => {
  const open = html.search(/<h1/i);
  if (open === -1) return "";
  const tagEnd = html.indexOf(">", open);
  if (tagEnd === -1) return "";
  const close = findFrom(html, /<\/h1>/, tagEnd + 1);
  return close ? html.slice(tagEnd + 1, close.index) : "";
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
  const h1 = firstH1(htmlString);
  const h1Lines = htmlToText(h1)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const edifice = h1Lines.length > 1 ? h1Lines.slice(1).join(" ") : "";
  const title = overrides.title || (edifice ? `Constat d'état – ${edifice}` : "Constat d'état");

  const redacteur = stateReportRedacteur(htmlString);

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
  const objet = labelledValue(htmlString, /Objet de la demande/, /<\/(?:strong|b|p)>/);
  const demandeur = labelledValue(htmlString, /Demandeur/, /<br\s*\/?>/);
  const redacteur = labelledValue(htmlString, /Votre interlocuteur/, BOLD_CLOSE);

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
