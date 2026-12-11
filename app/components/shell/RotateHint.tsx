// Petunjuk putar perangkat ke landscape / layar penuh (gaya: app/styles/base/rotate-hint.css).
export default function RotateHint() {
  return (
    <div id="rotate-hint">
      <div className="rot-icon">
        <svg
          viewBox="0 0 24 24"
          width="1em"
          height="1em"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
        </svg>
      </div>
      <div>
        TAP FOR FULLSCREEN
        <br />
        AND LANDSCAPE
      </div>
      <small>
        (iPhone/iPad: Share -&gt; Add to Home Screen, unlock screen rotation trus miringin aja device nya)
      </small>
    </div>
  );
}
