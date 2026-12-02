import { describe, expect, it } from "vitest";
import { getJobCategory } from "./jobCategories";

// Classification validated in Notion (2026-12): job titles found in the user table
const expected: Record<string, string[]> = {
  "Architecte des bâtiments de France": [
    "abf",
    "ABF",
    "ABF Cheffe de service",
    "ABF cheffe UDAP72",
    "ABF - cheffe du service",
    "ABF - adjoint au chef de l'UDAP de Paris",
    "ABF UDAP 17",
    "Adjoint ABF 2A",
    "Chef de l'UDAP de Moselle, ABF",
    "Architecte Adjointe ABF",
    "Architecte des bâtiments de France",
    "Architecte des Bâtiments de France",
    "architecte des batiments de france",
    "Architecte des bâtiments de france",
    "Architecte d.p.l.g. - Adjointe au chef de l'UDAP 47",
    "Architecte D.E., Adjointe à la cheffe de service",
    "adjointe UDAP 48",
  ],
  Technicien: [
    "Technicien bâtiments de France",
    "TscbF",
    "TSCBF",
    "Technicien des bâtiments de France",
    "Technicien",
    "TBF",
    "Technicienne",
    "technicienne",
    "technicien des bâtiment d eFrance",
    "Technicien - instructeur",
    "TSCBF/AP",
    "Technicienne des Services Culturels des Bâtiments de France",
  ],
  "Secrétariat, assistants et gestionnaires": [
    "secrétaire administrative",
    "SECRETAIRE ADMINISTRATIF",
    "Secrétaire",
    "secrétariat",
    "Assistante -secrétariat MH",
    "SA",
    "Adjoint Administratif",
    "Adjoint administratif",
    "Assistante administrative",
    "ASSISTANTE ADMINISTRATIVE ET TECHNIQUE",
    "assistante en charge du suivi financier et administratif des travaux d'entretien - bureau conservation travaux",
    "Assistante UDAP 70/90",
    "gestionnaire",
  ],
  "Conservateur régional des monuments historiques": [
    "CRMH adj",
    "CRMH",
    "Conservateur",
    "Conservatrice régionale des monuments historiques",
    "CRMH adjointe - site de Metz",
    "conservatrice monuments historiques",
    "Conservateur régional des monuments historiques",
    "Conservateur des monuments historiques",
    "Conservatrice MH",
    "Agent en charge du CST",
  ],
  "Conservateur des antiquités et objets d'art": [
    "Conservateur des antiquités et objets d'art",
    "CAOA",
    "Conservatrice des antiquités et objets d'art",
  ],
  "Ingénieur des services culturels": [
    "Iscp",
    "Ingénieur des services culturels et du patrimoine, Adjoint au chef de l'UDAP",
    "Ingénieure du patrimoine",
    "Ingénieur des services culturels",
    "Ingénieure des services culturels",
    "Ingénieur du patrimoine",
    "ISCP",
    "ingénieur du patrimoine",
    "Ingénieur",
  ],
  "Instructeurs urbanisme / ADS": [
    "Assistante d'études en urbanisme",
    "Assistante ADS/Urbanisme",
    "ASSISTANTE INSTRUCTRICE",
    "instructeur",
    "Instructrice",
    "instructrice",
    "gestionnaire instructrice",
    "instructeur contrôleur en architecture et en urbanisme",
  ],
  "Direction et administration": [
    "DRAC adjoint",
    "Chef du bureau de l'expertise et des métiers - SDMHSP",
    "Chargée de mission bureau de l'expertise et des métiers",
    "Numérisation et valorisation des contenus - base Eligis",
    "Directrice de projet transformation et innovation numérique",
    "Responsable Atelier numérique",
    "Responsable partenariat",
    "Designer",
    "Développeur",
  ],
  "Chargés de mission patrimoine": [
    "Chargée de la protection des monuments historiques",
    "Chargée de la protection",
    "chargée de conservation et restauration de monuments historiques",
    "Chargé de restauration et de conservation du patrimoine",
    "inspecteur des patrimoines et de l'architecture",
    "Chargée de missions",
    "Chargé des missions sur le patrimoine",
  ],
};

describe("getJobCategory", () => {
  for (const [category, jobs] of Object.entries(expected)) {
    it.each(jobs)(`classes "%s" as ${category}`, (job) => {
      expect(getJobCategory(job)).toBe(category);
    });
  }

  it("ignores the test account", () => {
    expect(getJobCategory("Poinçonneur des lilas")).toBeNull();
  });

  it("reports empty jobs", () => {
    expect(getJobCategory(null)).toBe("Non renseigné");
    expect(getJobCategory("  ")).toBe("Non renseigné");
  });
});
