import { Router, type IRouter } from "express";
import healthRouter from "./health";
import proxyRouter from "./proxy";
import youtubeRouter from "./youtube";
import siteStateRouter from "./siteState";
import presenceRouter from "./presence";
import cocoxHubRouter from "./cocoxHub";

const router: IRouter = Router();

router.use(healthRouter);
router.use(proxyRouter);
router.use(youtubeRouter);
router.use(siteStateRouter);
router.use(presenceRouter);
router.use(cocoxHubRouter);

export default router;
