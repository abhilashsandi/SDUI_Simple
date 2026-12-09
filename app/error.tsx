'use client';

export default function ErrorPage() {
  return (
    <main>
      <h1 className="title">This page could not be loaded</h1>
      <p className="my-4">Check that the BFF is running, then reload the page.</p>
      <button type="button" className="button button-primary" onClick={() => location.reload()}>
        Reload
      </button>
    </main>
  );
}
