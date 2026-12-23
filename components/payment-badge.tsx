import type { PaymentStatus } from "@/lib/types";

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={"status payment-status payment-" + status}>
      Payment: {status}
    </span>
  );
}
