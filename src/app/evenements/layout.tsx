import { AppLayout } from "@/components/ui";
import { LIENS } from "../wiki/liens";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppLayout liens={LIENS}>{children}</AppLayout>;
}
