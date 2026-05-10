import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { departmentsTable } from "@workspace/db";
import { CreateDepartmentBody, DeleteDepartmentParams, ListDepartmentsQueryParams, UpdateDepartmentBody, UpdateDepartmentParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

function mapDept(d: typeof departmentsTable.$inferSelect) {
  return {
    id: d.id,
    name: d.name,
    institutionId: d.institutionId,
    description: d.description,
    createdAt: d.createdAt.toISOString(),
  };
}

router.get("/departments", async (req, res) => {
  try {
    const query = ListDepartmentsQueryParams.parse(req.query);
    let departments = await db.select().from(departmentsTable);
    if (query.institutionId) {
      departments = departments.filter(d => d.institutionId === query.institutionId);
    }
    return res.json(departments.map(mapDept));
  } catch (err) {
    req.log.error({ err }, "Error listing departments");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/departments", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const body = CreateDepartmentBody.parse(req.body);
    const [dept] = await db.insert(departmentsTable).values(body).returning();
    return res.status(201).json(mapDept(dept));
  } catch (err) {
    req.log.error({ err }, "Error creating department");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/departments/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const { id } = UpdateDepartmentParams.parse({ id: parseInt(req.params.id) });
    const body = UpdateDepartmentBody.parse(req.body);
    const [dept] = await db.update(departmentsTable).set(body).where(eq(departmentsTable.id, id)).returning();
    if (!dept) return res.status(404).json({ error: "Not found" });
    return res.json(mapDept(dept));
  } catch (err) {
    req.log.error({ err }, "Error updating department");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/departments/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const { id } = DeleteDepartmentParams.parse({ id: parseInt(req.params.id) });
    await db.delete(departmentsTable).where(eq(departmentsTable.id, id));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting department");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
