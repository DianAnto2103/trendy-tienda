import { EntryShowcase } from "@/components/home/entry-showcase";
import { StoreShell } from "@/components/layout/store-shell";
import { ENTRY_HERO_BANNERS } from "@/data/home";

export default function EntryPage() {
  return (
    <StoreShell entry>
      <EntryShowcase banners={ENTRY_HERO_BANNERS} />
    </StoreShell>
  );
}
