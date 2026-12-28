"use client";

export default function RouteError({ reset }: { reset: () => void }) {
  return <section className="wrap page-shell">
    <div className="empty-state" role="alert">
      <h1>This page couldn’t be loaded.</h1>
      <p>Try again in a moment.</p>
      <button className="button" type="button" onClick={reset}>Try again</button>
    </div>
  </section>;
}
