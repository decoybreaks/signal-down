import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <p className="eyebrow">404</p>
      <h1>Signal lost</h1>
      <p className="lede">That page is not on the dial.</p>
      <p>
        <Link href="/">Back to the latest mix</Link>
      </p>
    </>
  );
}
