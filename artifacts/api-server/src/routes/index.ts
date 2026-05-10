import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import institutionsRouter from "./institutions";
import departmentsRouter from "./departments";
import documentsRouter from "./documents";
import templatesRouter from "./templates";
import plansRouter from "./plans";
import dashboardRouter from "./dashboard";
import timetableRouter from "./timetable";
import sessionPlansRouter from "./session-plans";

const router: IRouter = Router();

router.use(healthRouter);
router.use(profileRouter);
router.use(institutionsRouter);
router.use(departmentsRouter);
router.use(documentsRouter);
router.use(templatesRouter);
router.use(plansRouter);
router.use(dashboardRouter);
router.use(timetableRouter);
router.use(sessionPlansRouter);

export default router;
