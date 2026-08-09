import { Router, type IRouter } from "express";
import { authenticate, type AuthRequest } from "../middlewares/auth.middleware";
import { Order } from "../models/Order";
import { logger } from "../lib/logger";

const router: IRouter = Router();
const CASHFREE_API_VERSION = "2023-08-01";

function cashfreeConfig() {
  const appId = process.env["CASHFREE_APP_ID"];
  const secretKey = process.env["CASHFREE_SECRET_KEY"];
  const environment = process.env["CASHFREE_ENVIRONMENT"] === "production" ? "production" : "sandbox";
  const baseUrl = environment === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
  return { appId, secretKey, environment, baseUrl };
}

function cashfreeHeaders(appId: string, secretKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-api-version": CASHFREE_API_VERSION,
    "x-client-id": appId,
    "x-client-secret": secretKey,
  };
}

// POST /payment/create-order
router.post("/payment/create-order", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { amount, currency = "INR", customerPhone, customerEmail } = req.body;
  if (!amount) {
    res.status(400).json({ error: "Amount is required" });
    return;
  }

  const { appId, secretKey, environment, baseUrl } = cashfreeConfig();
  if (!appId || !secretKey) {
    res.status(503).json({ error: "Cashfree payments are not configured. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY." });
    return;
  }

  try {
    const cashfreeOrderId = `abhimart_${req.user!.id.slice(-8)}_${Date.now()}`;
    const response = await fetch(`${baseUrl}/orders`, {
      method: "POST",
      headers: {
        ...cashfreeHeaders(appId, secretKey),
        "x-idempotency-key": cashfreeOrderId,
      },
      body: JSON.stringify({
        order_id: cashfreeOrderId,
        order_amount: Number(amount),
        order_currency: currency,
        customer_details: {
          customer_id: req.user!.id,
          customer_phone: customerPhone ?? "9999999999",
          ...(customerEmail ? { customer_email: customerEmail } : {}),
        },
        order_meta: {
          return_url: `${process.env["APP_PUBLIC_URL"] ?? ""}/checkout?cashfree_order_id=${cashfreeOrderId}`,
        },
      }),
    });
    const data = await response.json() as {
      cf_order_id?: string;
      order_id?: string;
      order_amount?: number;
      order_currency?: string;
      payment_session_id?: string;
      message?: string;
    };
    if (!response.ok || !data.payment_session_id) {
      logger.error({ status: response.status, data }, "Cashfree order creation failed");
      res.status(502).json({ error: data.message ?? "Cashfree order creation failed" });
      return;
    }
    res.json({
      cashfreeOrderId: data.order_id ?? cashfreeOrderId,
      cashfreeCfOrderId: data.cf_order_id ?? null,
      paymentSessionId: data.payment_session_id,
      amount: data.order_amount ?? Number(amount),
      currency: data.order_currency ?? currency,
      environment,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create Cashfree order");
    res.status(500).json({ error: "Payment order creation failed" });
  }
});

// POST /payment/verify
router.post("/payment/verify", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { cashfreeOrderId, orderId } = req.body;
  if (!cashfreeOrderId || !orderId) {
    res.status(400).json({ error: "Missing payment verification fields" });
    return;
  }

  const { appId, secretKey, baseUrl } = cashfreeConfig();
  if (!appId || !secretKey) {
    res.status(503).json({ error: "Cashfree payments are not configured." });
    return;
  }

  try {
    const response = await fetch(`${baseUrl}/orders/${encodeURIComponent(cashfreeOrderId)}`, {
      headers: cashfreeHeaders(appId, secretKey),
    });
    const data = await response.json() as {
      order_status?: string;
      cf_order_id?: string;
      order_id?: string;
      message?: string;
    };
    if (!response.ok || data.order_status !== "PAID") {
      res.status(400).json({ error: data.message ?? "Cashfree payment is not complete." });
      return;
    }
    const order = await Order.findOneAndUpdate(
      { _id: orderId, userId: req.user!.id },
      {
        paymentStatus: "paid",
        status: "confirmed",
        cashfreeOrderId: data.order_id ?? cashfreeOrderId,
        cashfreePaymentId: data.cf_order_id,
      },
      { new: true },
    );
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json({ message: "Payment verified successfully" });
  } catch (err) {
    req.log.error({ err }, "Failed to verify Cashfree payment");
    res.status(502).json({ error: "Payment verification failed" });
  }
});

export default router;
