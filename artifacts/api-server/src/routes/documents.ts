import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { documentsTable } from "@workspace/db";
import { DeleteDocumentParams, GetDocumentParams, ListDocumentsQueryParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ts = Date.now();
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${ts}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv"];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(pdf|docx|txt|csv)$/i)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, TXT, and CSV files are allowed"));
    }
  },
});

function inferFileType(mimetype: string, name: string): "pdf" | "docx" | "txt" {
  if (mimetype.includes("pdf") || name.endsWith(".pdf")) return "pdf";
  if (mimetype.includes("wordprocessingml") || name.endsWith(".docx")) return "docx";
  return "txt";
}

function extractTextFromBuffer(buffer: Buffer, fileType: string): string {
  if (fileType === "txt") {
    return buffer.toString("utf-8").slice(0, 50000);
  }
  // For PDF/DOCX extract readable ASCII text as a best-effort fallback
  const raw = buffer.toString("latin1");
  const text = raw.replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
  return text.slice(0, 50000);
}

function mapDoc(d: typeof documentsTable.$inferSelect) {
  return {
    id: d.id,
    title: d.title,
    fileType: d.fileType,
    filePath: d.filePath,
    extractedText: d.extractedText,
    tag: d.tag,
    institutionId: d.institutionId,
    courseName: d.courseName,
    level: d.level,
    unitCode: d.unitCode,
    uploadedAt: d.uploadedAt.toISOString(),
    uploadedById: d.uploadedById,
  };
}

router.get("/documents", async (req, res) => {
  try {
    const query = ListDocumentsQueryParams.parse(req.query);
    let docs = await db.select().from(documentsTable);
    if (query.institutionId) docs = docs.filter(d => d.institutionId === query.institutionId);
    return res.json(docs.map(mapDoc));
  } catch (err) {
    req.log.error({ err }, "Error listing documents");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/documents/:id", async (req, res) => {
  try {
    const { id } = GetDocumentParams.parse({ id: parseInt(req.params.id) });
    const doc = await db.query.documentsTable.findFirst({ where: eq(documentsTable.id, id) });
    if (!doc) return res.status(404).json({ error: "Not found" });
    return res.json(mapDoc(doc));
  } catch (err) {
    req.log.error({ err }, "Error getting document");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/documents/:id", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const { id } = DeleteDocumentParams.parse({ id: parseInt(req.params.id) });
    const doc = await db.query.documentsTable.findFirst({ where: eq(documentsTable.id, id) });
    if (doc?.filePath && fs.existsSync(doc.filePath)) {
      try { fs.unlinkSync(doc.filePath); } catch { /* ignore */ }
    }
    await db.delete(documentsTable).where(eq(documentsTable.id, id));
    return res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting document");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Multipart file upload
router.post("/documents/upload", upload.single("file"), async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const fileType = inferFileType(req.file.mimetype, req.file.originalname);
    const title = (req.body.title as string | undefined)?.trim() || req.file.originalname;
    const tag = (req.body.tag as string | undefined) || null;
    const courseName = (req.body.courseName as string | undefined) || null;
    const level = (req.body.level as string | undefined) || null;
    const unitCode = (req.body.unitCode as string | undefined) || null;

    // Extract text from the uploaded file
    const buffer = fs.readFileSync(req.file.path);
    const extractedText = extractTextFromBuffer(buffer, fileType);

    const [doc] = await db.insert(documentsTable).values({
      title,
      fileType,
      filePath: req.file.path,
      extractedText: extractedText || null,
      institutionId: null,
      courseName,
      level,
      unitCode,
      tag,
      uploadedById: userId,
    }).returning();

    return res.status(201).json(mapDoc(doc));
  } catch (err) {
    req.log.error({ err }, "Error uploading document");
    return res.status(500).json({ error: "Failed to upload document" });
  }
});

// JSON-based create (for metadata-only registration)
router.post("/documents", async (req, res) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { title, fileType, filePath, institutionId, courseName, level, unitCode, tag, extractedText } = req.body;

    const [doc] = await db.insert(documentsTable).values({
      title: title ?? "Untitled Document",
      fileType: fileType ?? "pdf",
      filePath: filePath ?? "",
      institutionId: institutionId ?? null,
      courseName: courseName ?? null,
      level: level ?? null,
      unitCode: unitCode ?? null,
      tag: tag ?? null,
      extractedText: extractedText ?? null,
      uploadedById: userId,
    }).returning();

    return res.status(201).json(mapDoc(doc));
  } catch (err) {
    req.log.error({ err }, "Error creating document");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
