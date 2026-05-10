import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { GetProfileResponse, UpdateProfileBody, UpdateProfileResponse } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/profile", async (req, res) => {
  try {
    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) return res.status(401).json({ error: "Unauthorized" });

    let user = await db.query.usersTable.findFirst({
      where: eq(usersTable.clerkUserId, clerkUserId),
    });

    if (!user) {
      const [created] = await db.insert(usersTable).values({
        clerkUserId,
        role: "trainer",
      }).returning();
      user = created;
    }

    const parsed = GetProfileResponse.parse({
      id: user.id,
      clerkUserId: user.clerkUserId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      institutionId: user.institutionId,
      departmentId: user.departmentId,
      createdAt: user.createdAt.toISOString(),
    });

    return res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error getting profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/profile", async (req, res) => {
  try {
    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) return res.status(401).json({ error: "Unauthorized" });

    const body = UpdateProfileBody.parse(req.body);

    const [user] = await db.update(usersTable)
      .set({
        ...(body.firstName !== undefined && { firstName: body.firstName }),
        ...(body.lastName !== undefined && { lastName: body.lastName }),
        ...(body.role !== undefined && { role: body.role }),
        ...(body.institutionId !== undefined && { institutionId: body.institutionId }),
        ...(body.departmentId !== undefined && { departmentId: body.departmentId }),
      })
      .where(eq(usersTable.clerkUserId, clerkUserId))
      .returning();

    if (!user) return res.status(404).json({ error: "User not found" });

    const parsed = UpdateProfileResponse.parse({
      id: user.id,
      clerkUserId: user.clerkUserId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      institutionId: user.institutionId,
      departmentId: user.departmentId,
      createdAt: user.createdAt.toISOString(),
    });

    return res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error updating profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
