/**
 * The sealed flat-lay photograph turned into a live envelope.
 *
 * The photo is drawn several times on the same frame, cut along its real folds: the top flap swings
 * back on its hinge with `rotateX` (front side = photo, back side = paper), while the front of the
 * pocket — the two side flaps and the flap folded up from the base — stays above the sheet. The
 * sheet therefore rises from inside the envelope, tucked behind those folds, instead of floating
 * over its face. The sealed face sits on top of the mouth and dissolves only once the flap lifts.
 */
export type EnvelopeState = "sealed" | "cracking" | "opening";

const PHOTO = "/hero/sobre.jpg";

/** Envelope edges and fold creases, read from the photograph as % of its frame. */
const FLAP_FRONT = "polygon(22.3% 17.2%, 78.5% 18.4%, 50.2% 64%)";
const FLAP_BACK = "polygon(21.5% 18.4%, 77.7% 17.2%, 49.8% 64%)";
const BODY = "polygon(22.3% 83%, 78.5% 83%, 78.5% 18.4%, 50.2% 64%, 22.3% 17.2%)";

/**
 * The pocket's front, which keeps covering the sheet: two side flaps and the base flap. The base is a
 * triangle like the sides, and each side flap ends on the base flap's own edge, so the paper meets
 * without a gap. The base point stops under the wax seal (which sits at 44–59% in the photo).
 */
const SIDE_LEFT = "polygon(22.3% 17.2%, 22.3% 83%, 40% 70.2%)";
const SIDE_RIGHT = "polygon(78.5% 18.4%, 78.5% 83%, 60% 69.7%)";
const BASE_FLAP = "polygon(22.3% 83%, 78.5% 83%, 50% 63%)";
const POCKET_FRONT = [SIDE_LEFT, SIDE_RIGHT, BASE_FLAP];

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
          style={{ left: "24%", width: "52%", top: "12%", height: "77%" }}
        />
      </div>

      {/* the front of the pocket: side flaps and base flap, in front of the sheet */}
      <div
        aria-hidden
        className="env3d-front absolute inset-0"
        style={{ clipPath: BODY, zIndex: 40 }}
      >
        {POCKET_FRONT.map((clip) => (
          <div
            key={clip}
            className="absolute inset-0"
            style={{ filter: "drop-shadow(0 4px 7px rgba(74, 52, 32, 0.3))" }}
          >
            <img
              src={PHOTO}
              width={1184}
              height={880}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none"
              style={{ clipPath: clip }}
            />
          </div>
        ))}
      </div>

      {/* the sealed face over the mouth: the same photograph, so nothing shows until it dissolves */}
      <img
        src={PHOTO}
        width={1184}
        height={880}
        alt=""
        aria-hidden
        draggable={false}
        className="env3d-cover pointer-events-none absolute inset-0 h-full w-full select-none"
        style={{ clipPath: BODY, zIndex: 25 }}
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
