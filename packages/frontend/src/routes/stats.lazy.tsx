import { createLazyFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Stack, Typography, Box } from "@mui/material";
import { Alert, Button, Input, Table } from "#components/MUIDsfr.tsx";
import { Center } from "#components/MUIDsfr.tsx";
import { Spinner } from "#components/Spinner.tsx";
import { ofetch } from "ofetch";
import { ENV } from "../envVars";
import { getTokenOrRefresh } from "../db/Connector";
import { useClientTable } from "#components/SortableTable.tsx";
import { AccountsCharts, CRMHMapChart, DocumentsCharts, JobsChart, UdapMapChart } from "#components/StatsCharts.tsx";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const subMonths = (date: Date, months: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() - months);
  return d;
};

const formatPercent = (value: number, total: number): string => {
  if (total === 0) return "—";
  return `${Math.round((value / total) * 100)} %`;
};

const formatDate = (isoDate: string): string => isoDate.split("-").reverse().join("/");

const formatAverage = (value: number, total: number): string => {
  if (total === 0) return "—";
  return (value / total).toFixed(1);
};

// ---------------------------------------------------------------------------
// KPI card
// ---------------------------------------------------------------------------

const KpiCard = ({ label, value }: { label: ReactNode; value: string | number }) => (
  <Box
    sx={{
      border: "1px solid",
      borderColor: "divider",
      borderRadius: 1,
      p: "1.5rem",
      flex: "1 1 200px",
      minWidth: 0,
    }}
  >
    <Typography variant="h4" component="p" mb="0.25rem">
      {value}
    </Typography>
    <Typography variant="body2" color="text.secondary">
      {label}
    </Typography>
  </Box>
);

// Titre de niveau 3 de la page : même typographie (variant h4, 24px) pour tous les h3.
const SectionTitle = ({ children }: { children: ReactNode }) => (
  <Typography variant="h4" component="h3" mb="0">
    {children}
  </Typography>
);

// ---------------------------------------------------------------------------
// Constats by service table
// ---------------------------------------------------------------------------

type ServiceRow = {
  serviceId: string;
  serviceName: string | null;
  sentConstats: number;
  downloadedConstats: number;
  usedConstats: number;
  totalConstats: number;
};

const getServiceSearchText = (s: ServiceRow) => `${s.serviceName ?? ""} ${s.serviceId}`;

const serviceSortValues = {
  service: (s: ServiceRow) => s.serviceName ?? s.serviceId,
  totalConstats: (s: ServiceRow) => s.totalConstats,
  sentConstats: (s: ServiceRow) => s.sentConstats,
  downloadedConstats: (s: ServiceRow) => s.downloadedConstats,
  adoptionRate: (s: ServiceRow) => (s.totalConstats === 0 ? null : s.sentConstats / s.totalConstats),
  usageRate: (s: ServiceRow) => (s.totalConstats === 0 ? null : s.usedConstats / s.totalConstats),
};

const ConstatsByServiceTable = ({ rows }: { rows: ServiceRow[] }) => {
  const table = useClientTable({ rows, getSearchText: getServiceSearchText, sortValues: serviceSortValues });

  return (
    <Stack>
      <Input
        label="Filtrer par service"
        style={{ maxWidth: "400px" }}
        nativeInputProps={{
          type: "search",
          value: table.filter,
          onChange: (e) => table.setFilter(e.target.value),
        }}
      />
      {table.rows.length === 0 ? (
        <Alert severity="info" title="Aucun service ne correspond au filtre." />
      ) : (
        <Table
          id="constats-by-service-table"
          caption="Taux d'adoption par service"
          noCaption
          headers={[
            table.header("service", "Service"),
            table.header("totalConstats", "Constats créés"),
            table.header("sentConstats", "Constats envoyés"),
            table.header("downloadedConstats", "Constats téléchargés"),
            table.header("adoptionRate", "Taux d'adoption"),
            table.header("usageRate", "Taux d'utilisation (envoyés ou téléchargés)"),
          ]}
          data={table.rows.map((s) => [
            s.serviceName ?? s.serviceId,
            s.totalConstats,
            s.sentConstats,
            s.downloadedConstats,
            formatPercent(s.sentConstats, s.totalConstats),
            formatPercent(s.usedConstats, s.totalConstats),
          ])}
        />
      )}
    </Stack>
  );
};

// ---------------------------------------------------------------------------
// Stats page
// ---------------------------------------------------------------------------

const StatsPage = () => {
  const now = new Date();
  const [range, setRange] = useState<{ from: string; to: string }>({
    from: subMonths(now, 3).toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  });
  const [tmpRange, setTmpRange] = useState(range);

  const { from, to } = range;

  const publicQuery = useQuery({
    queryKey: ["stats", "public", from, to],
    queryFn: () =>
      ofetch<{
        totalConstats: number;
        totalReports: number;
        sentConstats: number;
        sentReports: number;
        totalUsers: number;
        agentUsers: number;
        authorizedAgents: number;
        usersWithNoDocuments: number;
        activeUsersInPeriod: number;
        deployedUdapCount: number;
        deployedCrmhCount: number;
        downloadedConstatsInPeriod: number;
        downloadedNotSentConstatsInPeriod: number;
        downloadTrackingSince: string | null;
        periodFrom: string;
        periodTo: string;
      }>(`${ENV.VITE_BACKEND_URL}/api/stats/public`, {
        query: { from, to },
      }),
  });

  const adminQuery = useQuery({
    queryKey: ["stats", "admin"],
    queryFn: async () => {
      const token = await getTokenOrRefresh();
      if (!token) throw new Error("No token");
      return ofetch<{
        constatsByService: Array<{
          serviceId: string;
          serviceName: string | null;
          sentConstats: number;
          downloadedConstats: number;
          usedConstats: number;
          totalConstats: number;
        }>;
        abandonedConstats: number;
        abandonedDownloadedConstats: number;
        abandonedReports: number;
        totalConstats: number;
        totalReports: number;
        totalUsers: number;
      }>(`${ENV.VITE_BACKEND_URL}/api/stats/admin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    retry: false,
  });

  const data = publicQuery.data;
  const totalUsers = data?.totalUsers ?? 0;
  const activeUsers = data?.activeUsersInPeriod ?? 0;
  const usersWithDocs = totalUsers - (data?.usersWithNoDocuments ?? 0);
  const totalDocuments = (data?.totalConstats ?? 0) + (data?.totalReports ?? 0);
  const deployedUdapCount = data?.deployedUdapCount ?? 0;
  const deployedCrmhCount = data?.deployedCrmhCount ?? 0;
  const abandonmentRate = adminQuery.isSuccess
    ? formatPercent(
        adminQuery.data.abandonedConstats + adminQuery.data.abandonedReports,
        adminQuery.data.totalConstats + adminQuery.data.totalReports,
      )
    : null;
  const ceAbandonmentRate = adminQuery.isSuccess
    ? formatPercent(adminQuery.data.abandonedConstats, adminQuery.data.totalConstats)
    : null;
  const crAbandonmentRate = adminQuery.isSuccess
    ? formatPercent(adminQuery.data.abandonedReports, adminQuery.data.totalReports)
    : null;

  return (
    <Stack maxWidth="960px" mx="auto" px="1.5rem" py="2rem" gap="2rem">
      <Typography variant="h1" component="h1">
        Statistiques
      </Typography>

      {/* ------------------------------------------------------------------ */}
      {/* Public stats                                                         */}
      {/* ------------------------------------------------------------------ */}
      <Stack gap="1.5rem">
        <Typography variant="h2" component="h2">
          <span aria-hidden="true">🏰</span> Patrinotes : le suivi en chiffres
        </Typography>

        <Typography>
          Patrinotes permet d'établir <b>rapidement</b> des documents <b>en mobilité</b> qui facilitent la bonne{" "}
          <b>compréhension de l'expertise</b> et assure la fiabilité et la ré-utilisation des informations, sans
          ressaisie.
        </Typography>

        <Typography>
          Il permet actuellement :
          <ul>
            <li style={{ fontWeight: "bold", marginTop: "16px" }}>
              La réalisation de constats d’état sur des immeubles monuments historiques
            </li>
            Le suivi de près de 46 000 immeubles classés et inscrits est opéré par les agents en charge du contrôle
            scientifique et technique des DRAC (CRMH et UDAP), dans le cadre de la “veille sanitaire”. Celle-ci repose
            principalement sur la saisie de constats d’état. Relativement peu de constats d’état étaient réalisés (Moins
            de 2% des monuments historiques ont fait l’objet d’une fiche de visite ou d’un état sanitaire dans AgrÉgée
            en 2024 avec 181 états sanitaires sur un objectif de 8 000/an), car, sans outil adapté, cette tâche est
            difficile et chronophage. L’objectif est d’augmenter la réalisation de constats d’état par un outil
            numérique en mobilité.
            <li style={{ fontWeight: "bold", marginTop: "16px" }}>La réalisation de compte-rendus sur site</li>
            L’outil permet de rendre compte des recommandations et conseils faits aux demandeurs rencontrés pour une
            demande d’autorisation de travaux par l’agent. Ce n’est pas une pratique obligatoire réglementaire mais cela
            permet d’éviter les quiproquos et le rallongement du traitement des dossiers des demandeurs. Notre objectif
            est donc l’adoption de cette pratique par les agents pour réduire les délais de traitement et le
            mécontentement potentiel des demandeurs.
          </ul>
        </Typography>

        {publicQuery.isLoading ? (
          <Center py="3rem">
            <Spinner />
          </Center>
        ) : publicQuery.isError ? (
          <Alert severity="error" title="Impossible de charger les statistiques." />
        ) : data ? (
          <>
            {/* Documents created */}
            <Stack gap="0.5rem">
              <SectionTitle>Nombre de documents créés</SectionTitle>
              <Box display="flex" flexWrap="wrap" gap="1rem">
                <KpiCard label="Nombre de constats créés en 2026" value={data.totalConstats} />
                <KpiCard label="Nombre de compte-rendus crées en 2026" value={data.totalReports} />
              </Box>
            </Stack>

            {/* Adoption */}
            <Stack gap="0.5rem">
              <SectionTitle>Adoption de l'outil</SectionTitle>
              <Box display="flex" flexWrap="wrap" gap="1rem">
                <KpiCard
                  label="Taux d'adoption (utilisateurs actifs par rapport aux utilisateurs inscrits)"
                  value={formatPercent(usersWithDocs, totalUsers)}
                />
                <KpiCard label="Nombre d’utilisateurs actifs (ayant créé au moins un document)" value={usersWithDocs} />
              </Box>
            </Stack>

            <Typography variant="h2" component="h2">
              Utilisation de Patrinotes dans le temps
            </Typography>

            <Typography>
              L'objectif est de comprendre si l'outil est utilisé régulièrement. Vous pouvez utiliser la sélection de
              dates pour comparer des périodes variées.
            </Typography>

            {/* Retention */}
            <Stack gap="0.5rem">
              <Box display="flex" flexWrap="wrap" gap="1rem" alignItems="flex-end">
                <Input
                  label="Du"
                  style={{ marginBottom: 0 }}
                  nativeInputProps={{
                    type: "date",
                    value: tmpRange.from,
                    max: tmpRange.to,
                    onChange: (e) => {
                      e.preventDefault();
                      setTmpRange((prev) => ({ ...prev, from: e.target.value }));
                    },
                  }}
                />
                <Input
                  label="Au"
                  style={{ marginBottom: 0 }}
                  nativeInputProps={{
                    type: "date",
                    value: tmpRange.to,
                    min: tmpRange.from,
                    onChange: (e) => {
                      e.preventDefault();
                      setTmpRange((prev) => ({ ...prev, to: e.target.value }));
                    },
                  }}
                />
                <Button type="button" onClick={() => setRange({ ...tmpRange })}>
                  Valider
                </Button>
              </Box>
              <AccountsCharts range={range} />
              <DocumentsCharts range={range} />

              <Box display="flex" flexWrap="wrap" gap="1rem">
                <KpiCard
                  label={
                    <Box>
                      Utilisateurs ayant envoyé au moins un document <br />
                      <Typography fontWeight="bold">
                        Soit {formatPercent(activeUsers, totalUsers)} d'utilisateurs actifs
                      </Typography>
                    </Box>
                  }
                  value={`${activeUsers}`}
                />
                <KpiCard
                  label={
                    <Box>
                      Documents réalisés par utilisateur
                      <Typography variant="body2" color="text.secondary" mt="0.25rem">
                        <b>{formatAverage(data.totalConstats, activeUsers)}</b> CE réalisés dont{" "}
                        <b>{formatAverage(data.sentConstats, activeUsers)}</b> envoyés par utilisateur en moyenne
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <b>{formatAverage(data.totalReports, activeUsers)}</b> CR réalisés dont{" "}
                        <b>{formatAverage(data.sentReports, activeUsers)}</b> envoyés par utilisateur en moyenne
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <b>{data.downloadedConstatsInPeriod}</b> CE téléchargés sur la période, dont{" "}
                        <b>{data.downloadedNotSentConstatsInPeriod}</b> non envoyés par mail
                        {data.downloadTrackingSince && range.from < data.downloadTrackingSince ? (
                          <> (téléchargements suivis depuis le {formatDate(data.downloadTrackingSince)})</>
                        ) : null}
                      </Typography>
                    </Box>
                  }
                  value={formatAverage(totalDocuments, activeUsers)}
                />
                {abandonmentRate !== null && (
                  <KpiCard
                    label={
                      <Box>
                        Part de documents restés en brouillon sur le nombre total de documents créés
                        <Typography variant="body2" color="text.secondary" mt="0.25rem">
                          <b>{ceAbandonmentRate}</b> d'abandon en cours de CE
                          {adminQuery.data!.abandonedDownloadedConstats > 0 ? (
                            <>
                              {" "}
                              (dont <b>{adminQuery.data!.abandonedDownloadedConstats}</b> téléchargés)
                            </>
                          ) : null}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          <b>{crAbandonmentRate}</b> d'abandon en cours de CR
                        </Typography>
                      </Box>
                    }
                    value={abandonmentRate}
                  />
                )}
              </Box>
            </Stack>
            <Typography variant="h2" component="h2">
              Déploiement de Patrinotes
            </Typography>

            <Typography>
              L’objectif est d’être déployé sur tout le territoire d'ici le courant de l'année 2027.
            </Typography>

            {/* Overview */}
            <Stack gap="0.5rem">
              <SectionTitle>Vue globale</SectionTitle>
              <Box display="flex" flexWrap="wrap" gap="1rem">
                <KpiCard label="Départements déployés en UDAP" value={deployedUdapCount} />
                <KpiCard label="Régions déployées en CRMH" value={deployedCrmhCount} />
                <KpiCard
                  label={`Part d'agents ayant créé un compte sur l'ensemble des agents autorisés (${data.agentUsers} sur ${data.authorizedAgents})`}
                  value={formatPercent(data.agentUsers, data.authorizedAgents)}
                />
              </Box>
            </Stack>
          </>
        ) : null}
      </Stack>

      {/* ------------------------------------------------------------------ */}
      {/* Admin stats (only visible when admin request succeeds)              */}
      {/* ------------------------------------------------------------------ */}
      {adminQuery.isSuccess && adminQuery.data && (
        <Stack gap={{ xs: "40px", lg: "64px" }}>
          {/* Jobs pie chart */}
          <Stack gap="0.5rem">
            <SectionTitle>Répartition des utilisateurs inscrits par métier</SectionTitle>
            <JobsChart />
          </Stack>

          <Stack>
            <Typography variant="h4" component="h3" mb="24px">
              Adoption par département en UDAP
            </Typography>
            <UdapMapChart />
          </Stack>
          <Stack>
            <Typography variant="h4" component="h3" mb="24px">
              Adoption par région en CRMH
            </Typography>
            <CRMHMapChart />
          </Stack>

          {/* Constats sent per service */}
          <Stack gap="0.5rem">
            <SectionTitle>Taux d'adoption par service</SectionTitle>
            {adminQuery.data.constatsByService.length === 0 ? (
              <Alert severity="info" title="Aucune donnée par service." />
            ) : (
              <ConstatsByServiceTable rows={adminQuery.data.constatsByService} />
            )}
          </Stack>
        </Stack>
      )}
    </Stack>
  );
};

export const Route = createLazyFileRoute("/stats")({
  component: StatsPage,
});
