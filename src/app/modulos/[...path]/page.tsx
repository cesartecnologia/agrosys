import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { modules } from "@/lib/modules";

export default async function ModulePage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const known = modules.some((module) => module.key === path[0]) || ["reports", "nfe"].includes(path[0]);
  const valid = path.length === 1 || (path.length === 2 && !["reports", "nfe"].includes(path[0])) ||
    (path[0] === "manutencoes" && path[1] === "veiculo" && (path.length === 3 || (path.length === 4 && path[3] === "novo") || (path.length === 5 && path[3] === "servico")));
  if (!known || !valid) notFound();
  return <AppShell key={path.join("/")} route={path} />;
}
