import { NextResponse } from "next/server";
import { availablePaymentMethods } from "@/lib/payment-config";

export const dynamic = "force-dynamic";

/** Which payment methods checkout may offer. Booleans only — bank details
 *  are shown to a customer only after they choose bank transfer. */
export async function GET() {
  const methods = await availablePaymentMethods();
  return NextResponse.json({
    methods: [
      ...(methods.paypal ? [{ id: "paypal", label: "PayPal" }] : []),
      ...(methods.bankTransfer ? [{ id: "bank_transfer", label: "Bank transfer" }] : [])
    ],
    paypal: methods.paypal,
    bankTransfer: methods.bankTransfer
  });
}
