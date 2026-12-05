import { AppLayout } from "@/components/ui";

const liens = [
  { href: "/espaces", label: "Espaces" },
  { href: "/evenements", label: "Événements" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppLayout liens={liens}>{children}</AppLayout>;
}
