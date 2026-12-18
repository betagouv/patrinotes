import { FastifyPluginAsyncTypebox, Type } from "@fastify/type-provider-typebox";
import { sql } from "kysely";
import { AppError } from "../features/errors";
import { db } from "../db/db";
import { userTSchema } from "../services/authService";
import { authenticateAdmin } from "./adminMiddleware";
import { makeDebug } from "../features/debug";
import { normalizeEmail } from "../features/email";
import { erasePersonalData, exportPersonalData } from "../features/personalData";
import { revokeUserSessions } from "../features/auth/sessions";

const debug = makeDebug("admin");

const sortDirTSchema = Type.Optional(Type.Union([Type.Literal("asc"), Type.Literal("desc")]));
const orderModifier = (dir: "asc" | "desc") => (dir === "asc" ? sql`asc nulls last` : sql`desc nulls last`);

const whitelistSortColumns = {
  email: "whitelist.email",
  createdAt: "whitelist.createdAt",
  hasUser: "hasUser",
  lastCreatedStateReport: "lastCreatedStateReport",
  lastFinishedStateReport: "lastFinishedStateReport",
} as const;

const usersSortColumns = {
  name: "user.name",
  email: "user.email",
  job: "user.job",
  service: "service.name",
  department: "service.department",
  role: "internal_user.role",
  createdAt: "internal_user.createdAt",
} as const;

const documentsByUserSortColumns = {
  name: "user.name",
  email: "user.email",
  job: "user.job",
  service: "service.name",
  createdCount: "createdCount",
  sentCount: "sentCount",
  downloadedCount: "downloadedCount",
  oldestUnsent: "oldestUnsent",
} as const;

const documentKindTSchema = Type.Union([Type.Literal("constats"), Type.Literal("reports")]);
type DocumentKind = "constats" | "reports";

const documentsByUserRowTSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  email: Type.String(),
  job: Type.Union([Type.String(), Type.Null()]),
  serviceId: Type.String(),
  serviceName: Type.Union([Type.String(), Type.Null()]),
  createdCount: Type.Number(),
  sentCount: Type.Number(),
  downloadedCount: Type.Number(),
  oldestUnsent: Type.Union([Type.String(), Type.Null()]),
});

type DocumentsAggregate = {
  user_id: string;
  created_count: number;
  sent_count: number;
  downloaded_count: number;
  oldest_unsent: string | null;
};

// One row per author: documents created, sent (a PDF was emailed: attachment_id set),
// downloaded (constats only) and the oldest one not sent yet, disabled documents excluded.
const documentsAggregate = (kind: DocumentKind) =>
  kind === "constats"
    ? sql<DocumentsAggregate>`(
        SELECT sr.created_by AS user_id,
          COUNT(*) AS created_count,
          COUNT(*) FILTER (WHERE sr.attachment_id IS NOT NULL) AS sent_count,
          COUNT(*) FILTER (WHERE EXISTS (
            SELECT 1 FROM constat_pdf_download cpd WHERE cpd.state_report_id = sr.id
          )) AS downloaded_count,
          TO_CHAR(MIN(sr.created_at) FILTER (WHERE sr.attachment_id IS NULL), 'YYYY-MM-DD') AS oldest_unsent
        FROM state_report sr
        WHERE sr.disabled IS NOT TRUE
        GROUP BY sr.created_by
      )`.as("docs")
    : sql<DocumentsAggregate>`(
        SELECT r."createdBy" AS user_id,
          COUNT(*) AS created_count,
          COUNT(*) FILTER (WHERE r.attachment_id IS NOT NULL) AS sent_count,
          0 AS downloaded_count,
          TO_CHAR(MIN(r."createdAt") FILTER (WHERE r.attachment_id IS NULL), 'YYYY-MM-DD') AS oldest_unsent
        FROM report r
        WHERE r.disabled IS NOT TRUE
        GROUP BY r."createdBy"
      )`.as("docs");

const documentsByUserQuery = (kind: DocumentKind, search: string | undefined) =>
  db
    .selectFrom("user")
    .leftJoin("service", "service.id", "user.service_id")
    .leftJoin(documentsAggregate(kind), (join) => join.onRef("docs.user_id", "=", "user.id"))
    .$if(!!search, (qb) =>
      qb.where((eb) =>
        eb.or([
          eb("user.name", "ilike", `%${search}%`),
          eb("user.email", "ilike", `%${search}%`),
          eb("user.job", "ilike", `%${search}%`),
          eb("service.name", "ilike", `%${search}%`),
          eb("service.id", "=", search!),
        ]),
      ),
    );

const selectDocumentsByUser = (kind: DocumentKind, search: string | undefined) =>
  documentsByUserQuery(kind, search).select([
    "user.id",
    "user.name",
    "user.email",
    "user.job",
    "user.service_id as serviceId",
    "service.name as serviceName",
    sql<number>`COALESCE(docs.created_count, 0)`.as("createdCount"),
    sql<number>`COALESCE(docs.sent_count, 0)`.as("sentCount"),
    sql<number>`COALESCE(docs.downloaded_count, 0)`.as("downloadedCount"),
    sql<string | null>`docs.oldest_unsent`.as("oldestUnsent"),
  ]);

const toDocumentsByUserRow = (r: {
  id: string;
  name: string;
  email: string;
  job: string | null;
  serviceId: string;
  serviceName: string | null;
  createdCount: number;
  sentCount: number;
  downloadedCount: number;
  oldestUnsent: string | null;
}) => ({
  id: r.id,
  name: r.name,
  email: r.email,
  job: r.job ?? null,
  serviceId: r.serviceId,
  serviceName: r.serviceName ?? null,
  createdCount: Number(r.createdCount),
  sentCount: Number(r.sentCount),
  downloadedCount: Number(r.downloadedCount),
  oldestUnsent: r.oldestUnsent ?? null,
});

export const adminPlugin: FastifyPluginAsyncTypebox = async (fastify) => {
  fastify.get(
    "/documents-by-user",
    {
      schema: {
        querystring: Type.Object({
          kind: Type.Optional(documentKindTSchema),
          page: Type.Optional(Type.Number({ default: 1 })),
          limit: Type.Optional(Type.Number({ default: 20 })),
          search: Type.Optional(Type.String()),
          sortBy: Type.Optional(
            Type.Union([
              Type.Literal("name"),
              Type.Literal("email"),
              Type.Literal("job"),
              Type.Literal("service"),
              Type.Literal("createdCount"),
              Type.Literal("sentCount"),
              Type.Literal("downloadedCount"),
              Type.Literal("oldestUnsent"),
            ]),
          ),
          sortDir: sortDirTSchema,
        }),
        response: {
          200: Type.Object({
            rows: Type.Array(documentsByUserRowTSchema),
            total: Type.Number(),
            page: Type.Number(),
            limit: Type.Number(),
            downloadTrackingSince: Type.Union([Type.String(), Type.Null()]),
          }),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const page = request.query.page ?? 1;
      const limit = request.query.limit ?? 20;
      const offset = (page - 1) * limit;
      const { kind = "constats", search, sortBy = "createdCount", sortDir = "desc" } = request.query;

      const [rows, countResult, trackingResult] = await Promise.all([
        selectDocumentsByUser(kind, search)
          .orderBy(sql.ref(documentsByUserSortColumns[sortBy]), orderModifier(sortDir))
          .orderBy("user.email")
          .limit(limit)
          .offset(offset)
          .execute(),
        documentsByUserQuery(kind, search).select(db.fn.countAll<number>().as("count")).executeTakeFirst(),
        kind === "constats"
          ? db
              .selectFrom("constat_pdf_download")
              .select(sql<string | null>`MIN(created_at)::date::text`.as("since"))
              .executeTakeFirst()
          : Promise.resolve(undefined),
      ]);

      return {
        rows: rows.map(toDocumentsByUserRow),
        total: Number(countResult?.count ?? 0),
        page,
        limit,
        downloadTrackingSince: trackingResult?.since ?? null,
      };
    },
  );

  fastify.get(
    "/documents-by-user/export",
    {
      schema: {
        querystring: Type.Object({
          kind: Type.Optional(documentKindTSchema),
          search: Type.Optional(Type.String()),
        }),
        response: { 200: Type.Array(documentsByUserRowTSchema) },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const { kind = "constats", search } = request.query;
      const rows = await selectDocumentsByUser(kind, search)
        .orderBy(sql.ref("createdCount"), orderModifier("desc"))
        .orderBy("user.email")
        .execute();
      return rows.map(toDocumentsByUserRow);
    },
  );

  fastify.get(
    "/me",
    { schema: { response: { 200: userTSchema } }, preHandler: [authenticateAdmin] },
    async (request) => {
      return request.user;
    },
  );

  fastify.get(
    "/whitelist",
    {
      schema: {
        querystring: Type.Object({
          page: Type.Optional(Type.Number({ default: 1 })),
          limit: Type.Optional(Type.Number({ default: 20 })),
          search: Type.Optional(Type.String()),
          sortBy: Type.Optional(
            Type.Union([
              Type.Literal("email"),
              Type.Literal("createdAt"),
              Type.Literal("hasUser"),
              Type.Literal("lastCreatedStateReport"),
              Type.Literal("lastFinishedStateReport"),
            ]),
          ),
          sortDir: sortDirTSchema,
        }),
        response: {
          200: Type.Object({
            data: Type.Array(
              Type.Object({
                email: Type.String(),
                createdAt: Type.String(),
                hasUser: Type.Boolean(),
                lastCreatedStateReport: Type.Union([Type.String(), Type.Null()]),
                lastFinishedStateReport: Type.Union([Type.String(), Type.Null()]),
              }),
            ),
            total: Type.Number(),
            page: Type.Number(),
            limit: Type.Number(),
          }),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const page = request.query.page ?? 1;
      const limit = request.query.limit ?? 20;
      const offset = (page - 1) * limit;
      const { search, sortBy = "createdAt", sortDir = "desc" } = request.query;
      debug("Fetching whitelist page", page, "with limit", limit);

      const baseQuery = db
        .selectFrom("whitelist")
        .$if(!!search, (qb) => qb.where("whitelist.email", "ilike", `%${search}%`));

      const [rows, countResult] = await Promise.all([
        baseQuery
          .select((eb) => [
            "whitelist.email",
            "whitelist.createdAt",
            eb
              .selectFrom("user")
              .whereRef("user.email", "=", "whitelist.email")
              .select(sql<boolean>`true`)
              .limit(1)
              .as("hasUser"),
            eb
              .selectFrom("state_report")
              .innerJoin("user", "user.id", "state_report.created_by")
              .whereRef("user.email", "=", "whitelist.email")
              .select(eb.fn.max("state_report.created_at"))
              .as("lastCreatedStateReport"),
            eb
              .selectFrom("state_report")
              .innerJoin("user", "user.id", "state_report.created_by")
              .innerJoin(
                "state_report_attachment",
                "state_report_attachment.state_report_id",
                "state_report.id",
              )
              .whereRef("user.email", "=", "whitelist.email")
              .where("state_report.attachment_id", "is not", null)
              .select(eb.fn.max("state_report_attachment.created_at"))
              .as("lastFinishedStateReport"),
          ])
          .orderBy(sql.ref(whitelistSortColumns[sortBy]), orderModifier(sortDir))
          .orderBy("whitelist.email")
          .limit(limit)
          .offset(offset)
          .execute(),
        baseQuery.select(db.fn.countAll<number>().as("count")).executeTakeFirst(),
      ]);

      return {
        data: rows.map((r) => ({
          email: r.email,
          createdAt: r.createdAt!,
          hasUser: r.hasUser ?? false,
          lastCreatedStateReport: r.lastCreatedStateReport ?? null,
          lastFinishedStateReport: r.lastFinishedStateReport ?? null,
        })),
        total: Number(countResult?.count ?? 0),
        page,
        limit,
      };
    },
  );

  fastify.post(
    "/whitelist",
    {
      schema: {
        body: Type.Object({ email: Type.String() }),
        response: {
          200: Type.Object({ email: Type.String() }),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const email = normalizeEmail(request.body.email);
      if (!email.includes("@")) {
        throw new AppError(400, "Le courriel n'est pas valide");
      }

      const existing = await db
        .selectFrom("whitelist")
        .where(sql`lower(trim(email))`, "=", email)
        .selectAll()
        .executeTakeFirst();
      if (existing) {
        throw new AppError(409, "Cet email est déjà dans la liste d'utilisateurs autorisés");
      }

      await db.insertInto("whitelist").values({ email }).execute();

      return { email };
    },
  );

  fastify.delete(
    "/whitelist",
    {
      schema: {
        body: Type.Object({ email: Type.String() }),
        response: {
          200: Type.Object({ message: Type.String() }),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const email = normalizeEmail(request.body.email);

      const existing = await db
        .selectFrom("whitelist")
        .where(sql`lower(trim(email))`, "=", email)
        .selectAll()
        .executeTakeFirst();
      if (!existing) {
        throw new AppError(404, "Email non trouvé dans la liste d'utilisateurs autorisés");
      }

      await db.deleteFrom("whitelist").where(sql`lower(trim(email))`, "=", email).execute();
      // the account is deactivated: its sessions end right away (checked on every request)
      const user = await db.selectFrom("user").select("id").where("email", "=", email).executeTakeFirst();
      if (user) await revokeUserSessions(user.id);

      return { message: "Email supprimé de la liste d'utilisateurs autorisés" };
    },
  );

  fastify.get(
    "/whitelist/export",
    {
      schema: {
        response: {
          200: Type.Array(
            Type.Object({
              email: Type.String(),
              createdAt: Type.String(),
            }),
          ),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async () => {
      const rows = await db.selectFrom("whitelist").selectAll().orderBy("createdAt", "desc").execute();
      return rows.map((r) => ({ email: r.email, createdAt: r.createdAt! }));
    },
  );

  fastify.get(
    "/users/export",
    {
      schema: {
        querystring: Type.Object({
          search: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Array(
            Type.Object({
              id: Type.String(),
              name: Type.String(),
              email: Type.String(),
              job: Type.Union([Type.String(), Type.Null()]),
              serviceId: Type.String(),
              serviceName: Type.Union([Type.String(), Type.Null()]),
              serviceDepartment: Type.Union([Type.String(), Type.Null()]),
              role: Type.Union([Type.String(), Type.Null()]),
              createdAt: Type.String(),
            }),
          ),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const { search } = request.query;

      const rows = await db
        .selectFrom("user")
        .leftJoin("internal_user", "internal_user.userId", "user.id")
        .leftJoin("service", "service.id", "user.service_id")
        .$if(!!search, (qb) =>
          qb.where((eb) =>
            eb.or([
              eb("user.name", "ilike", `%${search}%`),
              eb("user.email", "ilike", `%${search}%`),
              eb("service.name", "ilike", `%${search}%`),
              eb("service.id", "=", search!),
            ]),
          ),
        )
        .select([
          "user.id",
          "user.name",
          "user.email",
          "user.job",
          "user.service_id as serviceId",
          "service.name as serviceName",
          "service.department as serviceDepartment",
          "internal_user.role",
          "internal_user.createdAt",
        ])
        .orderBy("internal_user.createdAt", "desc")
        .execute();

      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        job: r.job ?? null,
        serviceId: r.serviceId,
        serviceName: r.serviceName ?? null,
        serviceDepartment: r.serviceDepartment ?? null,
        role: r.role ?? null,
        createdAt: r.createdAt!,
      }));
    },
  );

  fastify.get(
    "/users",
    {
      schema: {
        querystring: Type.Object({
          page: Type.Optional(Type.Number({ default: 1 })),
          limit: Type.Optional(Type.Number({ default: 20 })),
          search: Type.Optional(Type.String()),
          sortBy: Type.Optional(
            Type.Union([
              Type.Literal("name"),
              Type.Literal("email"),
              Type.Literal("job"),
              Type.Literal("service"),
              Type.Literal("department"),
              Type.Literal("role"),
              Type.Literal("createdAt"),
            ]),
          ),
          sortDir: sortDirTSchema,
        }),
        response: {
          200: Type.Object({
            users: Type.Array(
              Type.Object({
                id: Type.String(),
                name: Type.String(),
                email: Type.String(),
                job: Type.Union([Type.String(), Type.Null()]),
                serviceId: Type.String(),
                serviceName: Type.Union([Type.String(), Type.Null()]),
                serviceDepartment: Type.Union([Type.String(), Type.Null()]),
                role: Type.Union([Type.String(), Type.Null()]),
                createdAt: Type.String(),
              }),
            ),
            total: Type.Number(),
            page: Type.Number(),
            limit: Type.Number(),
          }),
        },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const page = request.query.page ?? 1;
      const limit = request.query.limit ?? 20;
      const offset = (page - 1) * limit;
      const { search, sortBy = "createdAt", sortDir = "desc" } = request.query;

      const baseQuery = db
        .selectFrom("user")
        .leftJoin("internal_user", "internal_user.userId", "user.id")
        .leftJoin("service", "service.id", "user.service_id")
        .$if(!!search, (qb) =>
          qb.where((eb) =>
            eb.or([
              eb("user.name", "ilike", `%${search}%`),
              eb("user.email", "ilike", `%${search}%`),
              eb("service.name", "ilike", `%${search}%`),
              eb("service.id", "=", search!),
            ]),
          ),
        );

      const [rows, countResult] = await Promise.all([
        baseQuery
          .select([
            "user.id",
            "user.name",
            "user.email",
            "user.job",
            "user.service_id as serviceId",
            "service.name as serviceName",
            "service.department as serviceDepartment",
            "internal_user.role",
            "internal_user.createdAt",
          ])
          .orderBy(sql.ref(usersSortColumns[sortBy]), orderModifier(sortDir))
          .orderBy("user.id")
          .limit(limit)
          .offset(offset)
          .execute(),
        baseQuery.select(db.fn.countAll<number>().as("count")).executeTakeFirst(),
      ]);

      return {
        users: rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          job: r.job ?? null,
          serviceId: r.serviceId,
          serviceName: r.serviceName ?? null,
          serviceDepartment: r.serviceDepartment ?? null,
          role: r.role ?? null,
          createdAt: r.createdAt!,
        })),
        total: Number(countResult?.count ?? 0),
        page,
        limit,
      };
    },
  );

  // RGPD: access request of an agent, received by email. JSON to send back to them.
  fastify.get(
    "/users/:id/personal-data",
    { schema: { params: Type.Object({ id: Type.String() }) }, preHandler: [authenticateAdmin] },
    async (request, reply) => {
      const data = await exportPersonalData(request.params.id);
      if (!data) throw new AppError(404, "Utilisateur non trouvé");

      console.info(`[rgpd] personal data of user ${request.params.id} exported by ${request.user!.id}`);
      reply.header("Content-Disposition", `attachment; filename="patrinotes-donnees-${request.params.id}.json"`);
      return data;
    },
  );

  // RGPD: erasure request of an agent. The email of the account is asked again, as a confirmation.
  fastify.delete(
    "/users/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String() }),
        body: Type.Object({ confirmEmail: Type.String() }),
        response: { 200: Type.Object({ message: Type.String() }) },
      },
      preHandler: [authenticateAdmin],
    },
    async (request) => {
      const { id } = request.params;
      const user = await db.selectFrom("user").select("email").where("id", "=", id).executeTakeFirst();
      if (!user) throw new AppError(404, "Utilisateur non trouvé");
      if (normalizeEmail(user.email) !== normalizeEmail(request.body.confirmEmail)) {
        throw new AppError(400, "L'email de confirmation ne correspond pas à celui du compte");
      }

      await erasePersonalData(id);
      console.info(`[rgpd] personal data of user ${id} erased by ${request.user!.id}`);
      return { message: "Données de l'utilisateur supprimées" };
    },
  );
};
