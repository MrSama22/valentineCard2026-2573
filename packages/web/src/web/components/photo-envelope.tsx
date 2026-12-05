/**
 * The sealed flat-lay photograph turned into a live envelope.
 *
 * The photo is used three times on the same frame: the body is clipped to the area below the two
 * flap creases, the top flap is clipped to the triangle above them and swings back on its real
 * hinge with `rotateX` (front side = photo, back side = paper), and the pocket behind it holds a
 * sheet that rises out. Nothing crossfades between two stills: the opening is one continuous move.
 */
export type EnvelopeState = "sealed" | "cracking" | "opening";

const PHOTO = "/hero/sobre.jpg";

/** Envelope edges and fold creases, read from the photograph as % of its frame. */
const FLAP_FRONT = "polygon(22.3% 17.2%, 78.5% 18.4%, 50.2% 64%)";
const FLAP_BACK = "polygon(21.5% 18.4%, 77.7% 17.2%, 49.8% 64%)";
const BODY = "polygon(22.3% 83%, 78.5% 83%, 78.5% 18.4%, 50.2% 64%, 22.3% 17.2%)";

export function PhotoEnvelope({
  state,
  className,
  shadow = true,
}: {
  state: EnvelopeState;
  className?: string;
  /** Drop the soft contact shadow when the envelope sits on a card of its own. */
  shadow?: boolean;
}) {
  return (
    <div
      className={`env3d ${className ?? ""}`}
      data-state={state}
      style={{ aspectRatio: "1184 / 880" }}
    >
      {shadow && (
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            left: "20%",
            right: "19%",
            top: "24%",
            bottom: "14%",
            borderRadius: "12px",
            background:
              "radial-gradient(58% 58% at 50% 50%, rgba(74,52,32,0.34), rgba(74,52,32,0) 72%)",
            filter: "blur(9px)",
            zIndex: 0,
          }}
        />
      )}

      {/* the inside of the pocket, exposed the moment the flap lifts */}
      <div
        aria-hidden
        className="env3d-interior absolute"
        style={{ left: "22.3%", right: "21.5%", top: "17.2%", bottom: "17%", zIndex: 0 }}
      />

      {/* the sheet waiting inside, cut at the envelope's bottom edge so it never hangs below */}
      <div
        className="absolute overflow-hidden"
        style={{ left: 0, right: 0, top: 0, bottom: "17%", zIndex: 35 }}
      >
        <div
          className="env3d-letter absolute"
          style={{ left: "29%", width: "42%", top: "16%", height: "55.4%" }}
        />
      </div>

      {/* the envelope body: the photograph, minus the flap */}
      <img
        src={PHOTO}
        width={1184}
        height={880}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
        style={{ clipPath: BODY, zIndex: 20 }}
      />

      {/* the flap on its hinge */}
        <div className="env3d-flap" style={{ zIndex: 30 }}>
        <div className="env3d-face absolute inset-0" style={{ clipPath: FLAP_FRONT }}>
          <img
            src={PHOTO}
            width={1184}
            height={880}
            alt=""
            aria-hidden
            draggable={false}
            className="h-full w-full select-none"
          />
          <span aria-hidden className="env3d-shade absolute inset-0" />
        </div>
        <div
          aria-hidden
          className="env3d-face env3d-back absolute inset-0"
          style={{ clipPath: FLAP_BACK }}
        />
      </div>
    </div>
  );
}
