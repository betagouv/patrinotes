import { Database, db } from "../db/db";

import { makeDebug } from "../features/debug";
import { AppError } from "../features/errors";
import { transactions } from "../db/schema";

const debug = makeDebug("user_service");
export class UserService {
  async changeService(userId: string, serviceId: string) {
    debug("Changing service for user", userId, "to", serviceId);
    const service = await db.selectFrom("service").where("id", "=", serviceId).selectAll().execute();
    if (!service[0]) {
      throw new AppError(400, "Le service n'existe pas");
    }

    const previous = await db.selectFrom("user").select("service_id").where("id", "=", userId).executeTakeFirst();
    const deptNumbers = service[0].dept_numbers?.split(",").map((num) => num.trim());

    // Joining any service is allowed (decision of 2026-11-04): each change is recorded in the audit log.
    // One transaction: the service and its departments (POP monuments) change together or not at all.
    await db.transaction().execute(async (trx) => {
      await trx.updateTable("user").set({ service_id: serviceId }).where("id", "=", userId).execute();
      await trx
        .insertInto("transactions")
        .values({
          id: crypto.randomUUID(),
          entity_id: userId,
          type: "user",
          op: "CHANGE_SERVICE",
          op_id: 0,
          tx_id: null,
          data: JSON.stringify({ from: previous?.service_id ?? null, to: serviceId }),
          user_id: userId,
          created_at: new Date().toISOString(),
        })
        .execute();

      if (deptNumbers && deptNumbers.length) {
        debug("Updating departments for user", userId, "to", deptNumbers);
        await trx.deleteFrom("user_dept").where("user_id", "=", userId).execute();
        for (const deptNumber of deptNumbers) {
          await trx.insertInto("user_dept").values({ user_id: userId, dept_number: deptNumber }).execute();
        }
      }
    });

    return { message: "Le service a été changé avec succès" };
  }
}

