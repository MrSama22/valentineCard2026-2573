/**
 * The sealed flat-lay photograph turned into a live envelope.
 *
 * The photo is drawn several times on the same frame, cut along its real folds: the top flap swings
 * back on its hinge with `rotateX` (front side = photo, back side = paper), while the front of the
 * pocket — the two side flaps and the flap folded up from the base — stays above the sheet. The
 * sheet therefore rises from inside the envelope, tucked behind those folds, instead of floating
 * over its face.
 *
 * The face itself never changes: one photograph is shown for the whole animation, so there is no
 * cross-fade between the sealed and the open envelope. Only the flap moves. The wax seal belongs to
 * the flap, so a patch of clean paper from the same photograph — kept inside the flap's own
 * silhouette — covers the spot the seal leaves behind when the flap turns away.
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

/** The flap's triangle grown 6% from its centroid, used to keep the seal patch from leaking out. */
const VEIL = "polygon(20.6% 16.2%, 80.2% 17.5%, 50.2% 65.9%)";
/** Soft hole over the seal (44.5–55.2% x, 43.9–59.1% y), filled with paper from higher up. */
const SEAL_MASK =
  "radial-gradient(6.5% 8.4% at 50% 51.5%, #000 92%, transparent 100%)";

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

      {/* paper behind the face, filling the mouth where the flap was cut out of the photograph */}
      <div
        aria-hidden
        className="env3d-interior absolute"
        style={{ left: "22.3%", right: "21.5%", top: "17.2%", bottom: "17%", zIndex: 0 }}
      />

      {/* the one face of the envelope: the same photograph from start to end, never faded */}
      <img
        src={PHOTO}
        width={1184}
        height={880}
        alt=""
        aria-hidden
        draggable={false}
        className="env3d-body pointer-events-none absolute inset-0 h-full w-full select-none"
        style={{ clipPath: BODY, zIndex: 0 }}
      />

      {/* the seal's leftover spot, repapered with the same sheet so nothing stays behind */}
      <div aria-hidden className="absolute inset-0" style={{ clipPath: VEIL, zIndex: 1 }}>
        <img
          src={PHOTO}
          width={1184}
          height={880}
          alt=""
          aria-hidden
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none"
          style={{
            transform: "translateY(-12%)",
            maskImage: SEAL_MASK,
            WebkitMaskImage: SEAL_MASK,
          }}
        />
      </div>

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
