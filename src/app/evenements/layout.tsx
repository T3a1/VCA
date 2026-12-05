import { AppLayout } from "@/components/ui";

const liens = [
  { href: "/espaces", label: "Espace" },
  { href: "/cloud", label: "Cloud" },
  { href: "/wiki", label: "Wiki" },
  { href: "/assistant", label: "Assistant" },
  { href: "/evenements", label: "Événements" },
  { href: "/calendrier", label: "Calendrier" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppLayout liens={liens}>{children}</AppLayout>;
}
