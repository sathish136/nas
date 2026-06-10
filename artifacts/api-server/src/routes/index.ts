import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import sharesRouter from "./shares";
import usersRouter from "./users";
import groupsRouter from "./groups";
import volumesRouter from "./volumes";
import backupsRouter from "./backups";
import protocolsRouter from "./protocols";
import networkRouter from "./network";
import logsRouter from "./logs";
import proxmoxRouter from "./proxmox";
import authRouter from "./auth";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use("/auth", authRouter);
router.use("/settings", settingsRouter);
router.use(healthRouter);
router.use("/dashboard", dashboardRouter);
router.use("/shares", sharesRouter);
router.use("/users", usersRouter);
router.use("/groups", groupsRouter);
router.use("/volumes", volumesRouter);
router.use("/backups", backupsRouter);
router.use("/protocols", protocolsRouter);
router.use("/network", networkRouter);
router.use("/logs", logsRouter);
router.use("/proxmox", proxmoxRouter);

export default router;
