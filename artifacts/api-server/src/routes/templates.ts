import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { templatesTable } from "@workspace/db";
import { CreateTemplateBody, DeleteTemplateParams, GetTemplateParams, UpdateTemplateBody, UpdateTemplateParams, ListTemplatesQueryParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

function mapTemplate(t: typeof templatesTable.$inferSelect) {
  return {
    id: t.id,
    name: t.name,
    type: t.type,
    sector: t.sector,
    institutionId: t.institutionId,
    columns: t.columns,
    isDefault: t.isDefault,
    createdAt: t.createdAt.toISOString(),
  };
}

router.get("/templates", async (req, res) => {
  try {
    const query = ListTemplatesQueryParams.parse(req.query);
    let templates = await db.select().from(templatesTable);
    if (query.type) templates = templates.filter(t => t.type === query.type);
    if (query.institutionId) templates = templates.filter(t => t.institutionId === query.institutionId);
    return res.json(templates.map(mapTemplate));
  } catch (err) {
    req.log.error({ err }, "Error listing templates");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/templates", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const body = CreateTemplateBody.parse(req.body);
    const [template] = await db.insert(templatesTable).values({
      name: body.name,
      type: body.type,
      sector: body.sector,
      institutionId: body.institutionId,
      columns: body.columns,
      isDefault: body.isDefault ?? false,
    }).returning();
    return res.status(201).json(mapTemplate(template));
  } catch (err) {
    req.log.error({ err }, "Error creating template");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/templates/:id", async (req, res) => {
  try {
    const { id } = GetTemplateParams.parse({ id: parseInt(req.params.id) });
    const template = await db.query.templatesTable.findFirst({ where: eq(templatesTable.id, id) });
    if (!template) return res.status(404).json({ error: "Not found" });
    return res.json(mapTemplate(template));
  } catch (err) {
    req.log.error({ err }, "Error getting template");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/templates/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const { id } = UpdateTemplateParams.parse({ id: parseInt(req.params.id) });
    const body = UpdateTemplateBody.parse(req.body);
    const [template] = await db.update(templatesTable).set(body).where(eq(templatesTable.id, id)).returning();
    if (!template) return res.status(404).json({ error: "Not found" });
    return res.json(mapTemplate(template));
  } catch (err) {
    req.log.error({ err }, "Error updating template");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/templates/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const { id } = DeleteTemplateParams.parse({ id: parseInt(req.params.id) });
    await db.delete(templatesTable).where(eq(templatesTable.id, id));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting template");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
