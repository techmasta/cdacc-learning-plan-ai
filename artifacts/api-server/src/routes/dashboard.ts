import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { plansTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";

const router = Router();

function mapPlan(p: typeof plansTable.$inferSelect) {
  return {
    id: p.id,
    unitTitle: p.unitTitle,
    unitCode: p.unitCode,
    level: p.level,
    trainerName: p.trainerName,
    className: p.className,
    numberOfTrainees: p.numberOfTrainees,
    totalDuration: p.totalDuration,
    deliveryMode: p.deliveryMode,
    numberOfSessions: p.numberOfSessions,
    sessionDuration: p.sessionDuration,
    institutionId: p.institutionId,
    departmentId: p.departmentId,
    createdById: p.createdById,
    templateId: p.templateId,
    status: p.status,
    versionNumber: p.versionNumber,
    complianceFlags: p.complianceFlags,
    improvementNotes: p.improvementNotes,
    dateOfPreparation: p.dateOfPreparation,
    dateOfRevision: p.dateOfRevision,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

router.get("/dashboard/stats", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const [totalPlans, draftPlans, approvedPlans, pendingReviewPlans] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(plansTable),
      db.select({ count: sql<number>`count(*)` }).from(plansTable).where(eq(plansTable.status, "draft")),
      db.select({ count: sql<number>`count(*)` }).from(plansTable).where(eq(plansTable.status, "approved")),
      db.select({ count: sql<number>`count(*)` }).from(plansTable).where(sql`${plansTable.status} IN ('trainer_review','hod_review','iqa_review')`),
    ]);

    return res.json({
      totalPlans: Number(totalPlans[0]?.count ?? 0),
      draftPlans: Number(draftPlans[0]?.count ?? 0),
      approvedPlans: Number(approvedPlans[0]?.count ?? 0),
      pendingReviewPlans: Number(pendingReviewPlans[0]?.count ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Error getting dashboard stats");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/recent-plans", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const plans = await db.select().from(plansTable).orderBy(desc(plansTable.updatedAt)).limit(10);
    return res.json(plans.map(mapPlan));
  } catch (err) {
    req.log.error({ err }, "Error getting recent plans");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/plans-by-status", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const rows = await db.select({
      status: plansTable.status,
      count: sql<number>`count(*)`,
    }).from(plansTable).groupBy(plansTable.status);
    return res.json(rows.map(r => ({ status: r.status, count: Number(r.count) })));
  } catch (err) {
    req.log.error({ err }, "Error getting plans by status");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
