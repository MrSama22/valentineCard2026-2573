import { Loader2 } from "lucide-react";
import { useAdminFunnel } from "../queries/cards";

export default function AdminPage() {
  const funnel = useAdminFunnel(true);

  if (funnel.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#B9A3AD]">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }
  if (funnel.isError || !funnel.data) {
    return (
      <main className="flex min-h-screen items-center justify-center font-sans text-[#B9A3AD]">
        Solo administradores.
      </main>
    );
  }

  const f = funnel.data;
  const stats: [string, number | string][] = [
    ["Cartas creadas", f.projects.total],
    ["Desbloqueadas", f.projects.unlocked],
    ["Pagos aprobados", f.approvedPayments],
    ["Visitas", f.counts.page_view ?? 0],
    ["Editor iniciado", f.counts.editor_started ?? 0],
    ["Guardadas", f.counts.save_card ?? 0],
    ["Abrieron pago", f.counts.checkout_clicked ?? 0],
    ["Cartas vistas", f.counts.card_viewed ?? 0],
    ["Visita → editor", `${f.conversion.viewToEditor}%`],
    ["Editor → pago", `${f.conversion.editorToModal}%`],
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12 font-sans">
      <h1 className="mb-8 font-serif text-3xl">Embudo</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm text-[#B9A3AD]">{label}</p>
            <p className="mt-1 text-2xl font-medium">{value}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
