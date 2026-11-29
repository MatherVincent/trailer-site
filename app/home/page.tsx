import { createClient } from "@supabase/supabase-js";
import { cacheTag } from "next/cache";

async function getTrailers(url: string, key: string) {
  'use cache';
  
  cacheTag('trailers-list'); 
  
  const supabase = createClient(url, key);
  
  // Haal de advertenties op én join direct de gerelateerde tabellen en afbeeldingen
  const { data: trailers, error } = await supabase
    .from("trailer_ad")
    .select(`
      id,
      title,
      description,
      price,
      first_registration,
      axis_configuration,
      brands ( name ),
      types ( name ),
      listing_images ( image_url, is_primary )
    `);
  
  if (error) {
    console.error("Fout bij ophalen trailers:", error.message);
  }
  
  return trailers;
}

export default async function Home() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return <p style={{ padding: "40px", color: "red" }}>Fout: Supabase omgevingsvariabelen ontbreken.</p>;
  }

  const trailers = await getTrailers(supabaseUrl, supabaseAnonKey);

  return (
    <div style={{ padding: "40px", fontFamily: "sans-serif" }}>
      <h1>Mather Trailer Verkoopsite</h1>
      <p>Welkom op de webshop. Bekijk ons huidige aanbod:</p>
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px", marginTop: "20px" }}>
        {trailers?.map((item) => {
          // Zoek de primaire afbeelding, of pak de eerste beschikbare foto
          const primaireAfbeelding = item.listing_images?.find((img: any) => img.is_primary)?.image_url 
            || item.listing_images?.[0]?.image_url;
            
          // Haal de namen netjes op uit de gejoinde objecten (of fallback naar 'Onbekend')
          const merkNaam = (item.brands as any)?.name || "Onbekend merk";
          const typeNaam = (item.types as any)?.name || "";

          return (
            <div key={item.id} style={{ border: "1px solid #ccc", padding: "20px", borderRadius: "8px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                {primaireAfbeelding && (
                  <img 
                    src={primaireAfbeelding} 
                    alt={item.title} 
                    style={{ width: "100%", height: "200px", objectFit: "cover", borderRadius: "4px", marginBottom: "10px" }} 
                  />
                )}
                {/* Toon de advertentietitel en daaronder het specifieke Merk + Type */}
                <h2 style={{ fontSize: "1.3rem", margin: "0 0 5px 0" }}>{item.title}</h2>
                <span style={{ display: "inline-block", background: "#eee", padding: "3px 8px", borderRadius: "4px", fontSize: "0.85rem", marginBottom: "10px" }}>
                  {merkNaam} {typeNaam}
                </span>
                
                <p style={{ fontSize: "0.95rem", color: "#333", lineHeight: "1.4" }}>{item.description}</p>
                <p><small style={{ color: "#666" }}>Bouwjaar: {new Date(item.first_registration).getFullYear()} | Assen: {item.axis_configuration}</small></p>
              </div>
              
              <div style={{ marginTop: "15px" }}>
                <strong style={{ fontSize: "1.4rem", color: "green" }}>
                  € {Number(item.price).toLocaleString('nl-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </strong>
              </div>
            </div>
          );
        })}
      </div>
      
      {(!trailers || trailers.length === 0) && (
        <p style={{ marginTop: "20px", color: "#666" }}>Er staan momenteel geen trailers te koop.</p>
      )}
    </div>
  );
}
