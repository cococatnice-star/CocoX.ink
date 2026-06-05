import { Router, type IRouter } from "express";
import healthRouter from "./health";
import proxyRouter from "./proxy";
import siteStateRouter from "./siteState";
import presenceRouter from "./presence";

const router: IRouter = Router();

router.use(healthRouter);
router.use(proxyRouter);
router.use(siteStateRouter);
router.use(presenceRouter);

export default router;
