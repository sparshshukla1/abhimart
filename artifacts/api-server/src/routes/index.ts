import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth.routes";
import categoriesRouter from "./categories.routes";
import productsRouter from "./products.routes";
import cartRouter from "./cart.routes";
import wishlistRouter from "./wishlist.routes";
import addressesRouter from "./addresses.routes";
import ordersRouter from "./orders.routes";
import couponsRouter from "./coupons.routes";
import paymentRouter from "./payment.routes";
import adminRouter from "./admin.routes";
import recentlyViewedRouter from "./recently-viewed.routes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(productsRouter);
router.use(cartRouter);
router.use(wishlistRouter);
router.use(addressesRouter);
router.use(ordersRouter);
router.use(couponsRouter);
router.use(paymentRouter);
router.use(adminRouter);
router.use(recentlyViewedRouter);

export default router;
