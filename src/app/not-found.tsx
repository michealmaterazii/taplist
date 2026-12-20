import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="narrow" style={{ textAlign: 'center', paddingTop: 120 }}>
      <h1 className="t-large">Nothing on this page.</h1>
      <p className="t-sub" style={{ marginTop: 8 }}>The link may be old, or the shop changed its name.</p>
      <Link href="/" className="btn" style={{ marginTop: 24 }}>Go to Taplist</Link>
    </main>
  );
}
