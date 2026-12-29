import { useEffect, useMemo } from "react";
import { useParams } from "wouter";
import { Loader2 } from "lucide-react";
import { CardView, HeartRain } from "../components/card-view";
import { MusicPlayer } from "../components/music-player";
import { SealedGate } from "../components/sealed-gate";
import { TEMPLATES, isTemplateId, type TemplatePalette } from "../../shared/templates";
import { track } from "../lib/analytics";
import { client } from "../lib/api";
import { usePublicCard } from "../queries/cards";

export default function CardPage() {
  const { slug } = useParams<{ slug: string }>();
  const card = usePublicCard(slug ?? "");

  useEffect(() => {
    if (!card.data || card.data.expired || !slug) return;
    track("card_viewed");
    client.projects.recordView({ slug }).catch(() => {});
    // Count once per load, not on every refetch.
  }, [card.data?.expired, slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const palette = useMemo<TemplatePalette | null>(() => {
    if (!card.data || card.data.expired) return null;
    const id = isTemplateId(card.data.template) ? card.data.template : "noche";
    return { ...TEMPLATES[id], accent: card.data.accent || TEMPLATES[id].accent };
  }, [card.data]);

  if (card.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#6E5A4E]">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (card.isError || !card.data) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center font-sans text-[#6E5A4E]">
        Esta carta no existe.
      </main>
    );
  }

  if (card.data.expired || !palette) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center font-sans">
        <div className="max-w-md space-y-4">
          <h1 className="font-serif text-3xl">Este link venció</h1>
          <p className="text-[#6E5A4E]">
            La persona que creó la carta puede desbloquearla para que vuelva a verse.
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              "Hola, me enviaste una carta digital pero el link ya venció. ¿Puedes reactivarla?",
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-[#25D366] px-5 py-3 text-sm font-medium text-[#0b1a10] hover:bg-[#1fb958]"
          >
            Avisarle a quien me la envió
          </a>
          <p className="text-xs text-[#6E5A4E]/80">
            ¿Tú la creaste?{" "}
            <a href="/" className="underline">
              Entra a tu cuenta
            </a>{" "}
            y desbloquéala.
          </p>
        </div>
      </main>
    );
  }

  const { data } = card;
  const template = isTemplateId(data.template) ? data.template : "noche";

  const letter = (
    <CardView
      senderName={data.senderName}
      recipientName={data.recipientName}
      specialDate={data.specialDate}
      message={data.message}
      photos={data.photos}
      template={template}
      countdown={data.countdown}
      showBrand={data.showBrand}
      togetherSince={data.togetherSince}
      coupons={data.coupons}
      photoLayout={data.photoLayout}
      fontStyle={data.fontStyle}
      accent={data.accent}
      ornament={data.ornament}
      ambientSound={data.ambientSound}
      smoothMotion={data.smoothMotion}
      readAll={data.readAll}
      blocks={data.blocks}
      musicUrl={data.musicUrl}
      sealed={data.sealed}
      hearts={data.hearts}
    />
  );

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12"
      style={{ background: "#F6EADB" }}
    >
      {/* warm paper glow behind the letter, same light as the landing */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_12%,rgba(217,164,65,0.22),transparent_62%)]"
      />
      {data.hearts && data.smoothMotion && <HeartRain color={palette.accent} />}
      <div className="relative z-10 w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
        {data.sealed ? (
          <SealedGate
            recipientName={data.recipientName}
            senderName={data.senderName}
            palette={palette}
            smooth={data.smoothMotion}
          >
            <div className="animate-in fade-in zoom-in-95 duration-700">{letter}</div>
          </SealedGate>
        ) : (
          letter
        )}
      </div>
      <MusicPlayer musicUrl={data.musicUrl} accent={palette.accent} />
      {data.premiumHidden && (
        <p className="absolute inset-x-0 bottom-4 z-10 mx-auto max-w-sm px-6 text-center font-sans text-xs text-[#6E5A4E]/80">
          Carta en plan gratis: el adorno, el sonido de sala y la marca se quitan cuando se desbloquea.
        </p>
      )}
    </main>
  );
}
