import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { BuyerBecomeSeller } from "@/components/dashboard/buyer-become-seller"

export default function BuyerBecomeSellerPage() {
  return (
    <BuyerShell>
      <BuyerBecomeSeller />
    </BuyerShell>
  )
}
