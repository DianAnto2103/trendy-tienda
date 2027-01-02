import { getCurrentAuthContext } from "@/features/auth/guards";
import { AccountPopup } from "./account-popup";

export function AccountNavFallback() {
  return <AccountPopup />;
}

export async function AccountNavButton() {
  const auth = await getCurrentAuthContext();
  return <AccountPopup role={auth?.role} />;
}
