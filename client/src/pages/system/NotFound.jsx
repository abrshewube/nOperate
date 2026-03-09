import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center space-y-4 text-center">
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-amber-400">
        404
      </p>
      <h1 className="text-2xl font-semibold text-zinc-50">
        The page you&apos;re looking for doesn&apos;t exist.
      </h1>
      <p className="max-w-md text-sm text-zinc-400">
        You might have followed an outdated link or mistyped the address. Use
        the button below to return to the restaurant portal.
      </p>
      <Link
        to="/"
        className="mt-2 inline-flex items-center rounded-full bg-amber-500 px-5 py-2 text-sm font-semibold text-stone-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-400"
      >
        Back to portal
      </Link>
    </section>
  );
}

export default NotFound;


