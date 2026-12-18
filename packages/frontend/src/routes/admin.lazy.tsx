import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Stack, Typography } from "@mui/material";
import { Alert, Button, Input, Pagination, Table } from "#components/MUIDsfr.tsx";
import { Center } from "#components/MUIDsfr.tsx";

const toCsv = (headers: string[], rows: (string | null)[][]): string => {
  const escape = (v: string | null) => {
    const s = v ?? "";
    return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n");
};

const downloadCsv = (filename: string, csv: string) => {
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
import { Spinner } from "#components/Spinner.tsx";
import { Tabs } from "#components/Tabs.tsx";
import { api, getErrorMessage } from "../api";
import useDebounce from "react-use/lib/useDebounce";
import { EnsureUser } from "#components/EnsureUser.tsx";
import { SortableHeader, type SortState } from "#components/SortableTable.tsx";

const PAGE_SIZE = 20;

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------

type WhitelistSortKey = "email" | "createdAt" | "hasUser" | "lastCreatedStateReport" | "lastFinishedStateReport";
type UsersSortKey = "name" | "email" | "job" | "service" | "department" | "role" | "createdAt";

const adminKeys = {
  whitelist: (page: number, search: string, sort: SortState<WhitelistSortKey>) =>
    ["admin", "whitelist", page, search, sort] as const,
  users: (page: number, search: string, sort: SortState<UsersSortKey>) =>
    ["admin", "users", page, search, sort] as const,
  documentsByUser: (kind: DocumentKind, page: number, search: string, sort: SortState<DocumentsByUserSortKey>) =>
    ["admin", "documents-by-user", kind, page, search, sort] as const,
};

type DocumentKind = "constats" | "reports";
type DocumentsByUserSortKey =
  | "name"
  | "email"
  | "job"
  | "service"
  | "createdCount"
  | "sentCount"
  | "downloadedCount"
  | "oldestUnsent";

// ---------------------------------------------------------------------------
// Whitelist panel
// ---------------------------------------------------------------------------

const WhitelistPanel = () => {
  const [page, setPage] = useState(1);
  const [newEmail, setNewEmail] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState<WhitelistSortKey>>(null);
  const queryClient = useQueryClient();

  const exportMutation = useMutation({
    mutationFn: () => api.get("/api/admin/whitelist/export"),
    onSuccess: (rows) => {
      const csv = toCsv(
        ["Email", "Date de création"],
        rows.map((r) => [r.email, r.createdAt ? new Date(r.createdAt).toLocaleString() : ""]),
      );
      downloadCsv("utilisateurs-autorises.csv", csv);
    },
  });

  useDebounce(
    () => {
      setSearch(searchInput);
      setPage(1);
    },
    300,
    [searchInput],
  );

  const { data, isLoading, error } = useQuery({
    queryKey: adminKeys.whitelist(page, search, sort),
    queryFn: () =>
      api.get("/api/admin/whitelist", {
        query: { page, limit: PAGE_SIZE, search: search || undefined, sortBy: sort?.key, sortDir: sort?.dir },
      }),
    placeholderData: keepPreviousData,
  });

  const onSortChange = (newSort: SortState<WhitelistSortKey>) => {
    setSort(newSort);
    setPage(1);
  };
  const header = (key: WhitelistSortKey, label: string) => (
    <SortableHeader label={label} sortKey={key} sort={sort} onSortChange={onSortChange} />
  );

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  const addMutation = useMutation({
    mutationFn: (email: string) => api.post("/api/admin/whitelist", { body: { email } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "whitelist"] });
      setNewEmail("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (email: string) => api.delete("/api/admin/whitelist", { body: { email } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "whitelist"] });
    },
  });

  const tableData =
    data?.data.map(({ email, createdAt, hasUser, lastCreatedStateReport, lastFinishedStateReport }) => [
      email,
      createdAt ? new Date(createdAt).toLocaleString() : "—",
      hasUser ? "Oui" : "Non",
      lastCreatedStateReport ? new Date(lastCreatedStateReport).toLocaleString() : "—",
      lastFinishedStateReport ? new Date(lastFinishedStateReport).toLocaleString() : "—",
      <Button
        key={email}
        priority="tertiary no outline"
        iconId="ri-delete-bin-line"
        iconPosition="left"
        size="small"
        onClick={() => {
          // removing an agent who has an account deactivates it: their sessions end right away
          if (
            hasUser &&
            !window.confirm(`${email} a un compte : il sera désactivé et l'agent déconnecté. Continuer ?`)
          ) {
            return;
          }
          deleteMutation.mutate(email);
        }}
        disabled={deleteMutation.isPending && deleteMutation.variables === email}
      >
        {deleteMutation.isPending && deleteMutation.variables === email ? "Suppression..." : "Supprimer"}
      </Button>,
    ]) ?? [];

  return (
    <Stack gap="1.5rem" pt="1.5rem">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newEmail.trim()) addMutation.mutate(newEmail.trim());
        }}
      >
        <Stack flexDirection="row" gap="1rem" alignItems="flex-end">
          <Input
            label="Adresse email"
            style={{ flex: 1, marginBottom: 0 }}
            state={addMutation.isError ? "error" : "default"}
            stateRelatedMessage={addMutation.isError ? getErrorMessage(addMutation.error) : undefined}
            nativeInputProps={{
              type: "email",
              placeholder: "email@example.com",
              value: newEmail,
              onChange: (e) => setNewEmail(e.target.value),
              disabled: addMutation.isPending,
            }}
          />
          <Button
            type="submit"
            iconId="ri-add-line"
            iconPosition="left"
            disabled={addMutation.isPending || !newEmail.trim()}
          >
            {addMutation.isPending ? "Ajout..." : "Ajouter"}
          </Button>
        </Stack>
      </form>

      {error && <Alert severity="error" title={getErrorMessage(error)} />}

      <Button
        priority="secondary"
        iconId="ri-download-line"
        iconPosition="left"
        size="small"
        onClick={() => exportMutation.mutate()}
        disabled={exportMutation.isPending}
      >
        {exportMutation.isPending ? "Export..." : "Exporter en CSV"}
      </Button>

      <Input
        label="Rechercher"
        nativeInputProps={{
          type: "search",
          placeholder: "Email...",
          value: searchInput,
          onChange: (e) => setSearchInput(e.target.value),
        }}
        style={{ maxWidth: "400px" }}
      />

      {isLoading ? (
        <Center py="3rem">
          <Spinner />
        </Center>
      ) : tableData.length === 0 ? (
        <Alert severity="info" title={search ? "Aucun email trouvé." : "Aucun email dans la liste d'utilisateurs autorisés."} />
      ) : (
        <Table
          id="whitelist-table"
          caption={`${data?.total ?? 0} email${(data?.total ?? 0) !== 1 ? "s" : ""} autorisé${(data?.total ?? 0) !== 1 ? "s" : ""}`}
          headers={[
            header("email", "Email"),
            header("createdAt", "Date de création"),
            header("hasUser", "Compte créé"),
            header("lastCreatedStateReport", "Dernier constat créé"),
            header("lastFinishedStateReport", "Dernier constat finalisé"),
            "",
          ]}
          data={tableData}
          noCaption={false}
        />
      )}

      {totalPages > 1 && (
        <Center>
          <Pagination
            key={`${page}-${search}-${sort?.key}-${sort?.dir}`}
            count={totalPages}
            defaultPage={page}
            getPageLinkProps={(nb) => ({
              onClick: (e) => {
                e.preventDefault();
                setPage(nb);
              },
              href: "#",
              key: `page-${nb}`,
            })}
          />
        </Center>
      )}
    </Stack>
  );
};

// ---------------------------------------------------------------------------
// Users panel
// ---------------------------------------------------------------------------

const UsersPanel = () => {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState<UsersSortKey>>(null);
  const exportMutation = useMutation({
    mutationFn: () => api.get("/api/admin/users/export", { query: { search: search || undefined } }),
    onSuccess: (rows) => {
      const csv = toCsv(
        ["Nom", "Email", "Fonction", "Service", "Département", "Rôle", "Date de création"],
        rows.map((u) => [
          u.name,
          u.email,
          u.job ?? "",
          u.serviceName ?? u.serviceId,
          u.serviceDepartment ?? "",
          u.role ?? "",
          u.createdAt ? new Date(u.createdAt).toLocaleString() : "",
        ]),
      );
      downloadCsv("utilisateurs.csv", csv);
    },
  });

  useDebounce(
    () => {
      setSearch(searchInput);
      setPage(1);
    },
    300,
    [searchInput],
  );

  const { data, isLoading, error } = useQuery({
    queryKey: adminKeys.users(page, search, sort),
    queryFn: () =>
      api.get("/api/admin/users", {
        query: { page, limit: PAGE_SIZE, search: search || undefined, sortBy: sort?.key, sortDir: sort?.dir },
      }),
    placeholderData: keepPreviousData,
  });

  const onSortChange = (newSort: SortState<UsersSortKey>) => {
    setSort(newSort);
    setPage(1);
  };
  const header = (key: UsersSortKey, label: string) => (
    <SortableHeader label={label} sortKey={key} sort={sort} onSortChange={onSortChange} />
  );

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  const tableData =
    data?.users.map((u) => [
      u.name,
      u.email,
      u.job ?? "—",
      u.serviceName ?? u.serviceId,
      u.serviceDepartment ?? "—",
      u.role ?? "—",
      u.createdAt ? new Date(u.createdAt).toLocaleString() : "—",
    ]) ?? [];

  return (
    <Stack gap="1.5rem" pt="1.5rem">
      <Input
        label="Rechercher"
        nativeInputProps={{
          placeholder: "Nom, email, service...",
          value: searchInput,
          onChange: (e) => setSearchInput(e.target.value),
        }}
        style={{ maxWidth: "400px" }}
      />

      {error && <Alert severity="error" title={getErrorMessage(error)} />}

      <Button
        priority="secondary"
        iconId="ri-download-line"
        iconPosition="left"
        size="small"
        onClick={() => exportMutation.mutate()}
        disabled={exportMutation.isPending}
      >
        {exportMutation.isPending ? "Export..." : "Exporter en CSV"}
      </Button>

      {isLoading ? (
        <Center py="3rem">
          <Spinner />
        </Center>
      ) : tableData.length === 0 ? (
        <Alert severity="info" title="Aucun utilisateur trouvé." />
      ) : (
        <Table
          id="users-table"
          caption={`${data?.total ?? 0} utilisateur${(data?.total ?? 0) !== 1 ? "s" : ""}`}
          headers={[
            header("name", "Nom"),
            header("email", "Email"),
            header("job", "Fonction"),
            header("service", "Service"),
            header("department", "Département"),
            header("role", "Rôle"),
            header("createdAt", "Date de création"),
          ]}
          data={tableData}
          noCaption={false}
        />
      )}

      {totalPages > 1 && (
        <Center>
          <Pagination
            key={`${page}-${search}-${sort?.key}-${sort?.dir}`}
            count={totalPages}
            defaultPage={page}
            getPageLinkProps={(nb) => ({
              onClick: (e) => {
                e.preventDefault();
                setPage(nb);
              },
              href: "#",
              key: `page-${nb}`,
            })}
          />
        </Center>
      )}
    </Stack>
  );
};

// ---------------------------------------------------------------------------
// Documents by user panel (CE / CR)
// ---------------------------------------------------------------------------

const formatIsoDate = (isoDate: string | null) => (isoDate ? isoDate.split("-").reverse().join("/") : "—");

const documentLabels = {
  constats: { plural: "constats", csv: "constats-par-utilisateur.csv" },
  reports: { plural: "compte-rendus", csv: "compte-rendus-par-utilisateur.csv" },
} as const;

const DocumentsByUserPanel = ({ kind }: { kind: DocumentKind }) => {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState<DocumentsByUserSortKey>>({ key: "createdCount", dir: "desc" });
  const withDownloads = kind === "constats";
  const labels = documentLabels[kind];

  const columns = [
    { key: "name", label: "Nom" },
    { key: "email", label: "Email" },
    { key: "job", label: "Fonction" },
    { key: "service", label: "Service" },
    { key: "createdCount", label: "Créés" },
    { key: "sentCount", label: "Envoyés" },
    ...(withDownloads ? [{ key: "downloadedCount", label: "Téléchargés" }] : []),
    { key: "oldestUnsent", label: "Plus ancien non envoyé" },
  ] as { key: DocumentsByUserSortKey; label: string }[];

  type Row = {
    name: string;
    email: string;
    job: string | null;
    serviceId: string;
    serviceName: string | null;
    createdCount: number;
    sentCount: number;
    downloadedCount: number;
    oldestUnsent: string | null;
  };
  const toCells = (r: Row, empty: string) => [
    r.name,
    r.email,
    r.job ?? empty,
    r.serviceName ?? r.serviceId,
    String(r.createdCount),
    String(r.sentCount),
    ...(withDownloads ? [String(r.downloadedCount)] : []),
    r.oldestUnsent ? formatIsoDate(r.oldestUnsent) : empty,
  ];

  const exportMutation = useMutation({
    mutationFn: () => api.get("/api/admin/documents-by-user/export", { query: { kind, search: search || undefined } }),
    onSuccess: (rows) => {
      downloadCsv(
        labels.csv,
        toCsv(
          columns.map((c) => c.label),
          rows.map((r) => toCells(r, "")),
        ),
      );
    },
  });

  useDebounce(
    () => {
      setSearch(searchInput);
      setPage(1);
    },
    300,
    [searchInput],
  );

  const { data, isLoading, error } = useQuery({
    queryKey: adminKeys.documentsByUser(kind, page, search, sort),
    queryFn: () =>
      api.get("/api/admin/documents-by-user", {
        query: { kind, page, limit: PAGE_SIZE, search: search || undefined, sortBy: sort?.key, sortDir: sort?.dir },
      }),
    placeholderData: keepPreviousData,
  });

  const onSortChange = (newSort: SortState<DocumentsByUserSortKey>) => {
    setSort(newSort);
    setPage(1);
  };

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const tableData = data?.rows.map((r) => toCells(r, "—")) ?? [];

  return (
    <Stack gap="1.5rem" pt="1.5rem">
      <Input
        label="Rechercher"
        nativeInputProps={{
          placeholder: "Nom, email, fonction, service...",
          value: searchInput,
          onChange: (e) => setSearchInput(e.target.value),
        }}
        style={{ maxWidth: "400px" }}
      />

      {error && <Alert severity="error" title={getErrorMessage(error)} />}

      <Button
        priority="secondary"
        iconId="ri-download-line"
        iconPosition="left"
        size="small"
        onClick={() => exportMutation.mutate()}
        disabled={exportMutation.isPending}
      >
        {exportMutation.isPending ? "Export..." : "Exporter en CSV"}
      </Button>

      {withDownloads && data?.downloadTrackingSince ? (
        <Typography variant="body2" color="text.secondary">
          Les téléchargements sont suivis depuis le {formatIsoDate(data.downloadTrackingSince)}.
        </Typography>
      ) : null}

      {isLoading ? (
        <Center py="3rem">
          <Spinner />
        </Center>
      ) : tableData.length === 0 ? (
        <Alert severity="info" title="Aucun utilisateur trouvé." />
      ) : (
        <Table
          id={`${kind}-by-user-table`}
          caption={`${labels.plural.charAt(0).toUpperCase()}${labels.plural.slice(1)} par utilisateur (${total} utilisateur${total !== 1 ? "s" : ""})`}
          headers={columns.map((c) => (
            <SortableHeader key={c.key} label={c.label} sortKey={c.key} sort={sort} onSortChange={onSortChange} />
          ))}
          data={tableData}
          noCaption={false}
        />
      )}

      {totalPages > 1 && (
        <Center>
          <Pagination
            key={`${page}-${search}-${sort?.key}-${sort?.dir}`}
            count={totalPages}
            defaultPage={page}
            getPageLinkProps={(nb) => ({
              onClick: (e) => {
                e.preventDefault();
                setPage(nb);
              },
              href: "#",
              key: `page-${nb}`,
            })}
          />
        </Center>
      )}
    </Stack>
  );
};

// ---------------------------------------------------------------------------
// Admin page
// ---------------------------------------------------------------------------

const AdminPage = () => {
  const navigate = useNavigate();
  const meQuery = useQuery({
    queryKey: ["admin", "me"],
    queryFn: () => api.get("/api/admin/me"),
    retry: false,
  });

  if (meQuery.isLoading) {
    return (
      <Center height="50vh">
        <Spinner />
      </Center>
    );
  }

  if (meQuery.isError) {
    const status = (meQuery.error as any)?.response?.status;
    const message =
      status === 403 ? "Vous n'avez pas les droits pour accéder à cette page." : getErrorMessage(meQuery.error);

    return (
      <Center flexDirection="column" gap="1.5rem" height="50vh">
        <Alert severity="error" title={message} />
        <Button
          iconId="ri-arrow-left-line"
          iconPosition="left"
          onClick={() => navigate({ to: "/", search: { document: "constats" } })}
        >
          Retour à l'accueil
        </Button>
      </Center>
    );
  }

  return (
    <Stack maxWidth="1200px" mx="auto" px="1.5rem" py="2rem" gap="1.5rem">
      <Typography variant="h1" component="h1">
        Administration
      </Typography>

      <Tabs
        options={[
          {
            id: "whitelist",
            label: "Liste d'utilisateurs autorisés",
            props: {},
            component: <WhitelistPanel />,
          },
          {
            id: "users",
            label: "Utilisateurs",
            props: {},
            component: <UsersPanel />,
          },
          {
            id: "constats",
            label: "Constats d'état",
            props: {},
            component: <DocumentsByUserPanel kind="constats" />,
          },
          {
            id: "reports",
            label: "Compte-rendus",
            props: {},
            component: <DocumentsByUserPanel kind="reports" />,
          },
        ]}
      />
    </Stack>
  );
};

export const Route = createLazyFileRoute("/admin")({
  component: () => (
    <EnsureUser>
      <AdminPage />
    </EnsureUser>
  ),
});
