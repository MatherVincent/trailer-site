import Link from 'next/link';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="dashboard-container">
      {/* Dit is je gedeelde navigatiemenu */}
      <nav>
        <ul>
          <li>
            <Link href="/dashboard">Dashboard Home</Link>
          </li>
          <li>
            <Link href="/dashboard/create">Nieuwe Advertentie</Link>
          </li>
          <li>
            <Link href="/dashboard/account">Mijn Account</Link>
          </li>
          <li>
            <Link href="/">← Verlaat Dashboard</Link>
          </li>
        </ul>
      </nav>

      <hr />

      {/* Hier wordt de inhoud van de actieve pagina ingeladen */}
      <section>
        {children}
      </section>
    </div>
  );
}
