import Link from 'next/link';

export default function LandingPage() {
  return (
    <main>
      <h1>Welkom op de Landingspagina</h1>
      <p>Dit is de eerste pagina die bezoekers zien.</p>
      
      {/* De link naar de homepagina */}
      <Link href="/home">
        Ga naar de Homepagina
      </Link>
    </main>
  );
}