"use client";

export default function ProfileError({ reset }: { reset: () => void }) {
  return <div className="wrap page-shell">
    <p role="alert">This profile could not be loaded.</p>
    <button className="button" onClick={reset}>Try again</button>
  </div>;
}
