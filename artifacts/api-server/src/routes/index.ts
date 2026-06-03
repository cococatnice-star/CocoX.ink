import { Router, type IRouter } from "express";
import healthRouter from "./health";
import proxyRouter from "./proxy";
import siteStateRouter from "./siteState";

const router: IRouter = Router();

router.use(healthRouter);
router.use(proxyRouter);
router.use(siteStateRouter);

export default router;
