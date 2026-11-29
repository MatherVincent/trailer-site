'use client'

import { useState } from "react";

interface FormulierProps {
  voegTrailerToe: (formData: FormData) => Promise<{ error?: string } | void>
  brands: any[] | null
  categories: any[] | null
  types: any[] | null
  springs: any[] | null
  brakes: any[] | null
  features: any[] | null
}

// Hulp-type om zowel het bestand als de preview-URL bij te houden
interface ImagePreview {
  file: File;
  previewUrl: string;
}

export default function FormulierComponent({
  voegTrailerToe,
  brands,
  categories,
  types,
  springs,
  brakes,
  features
}: FormulierProps) {
  const [uploadedImages, setUploadedImages] = useState<ImagePreview[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const MAX_FILES = 10;
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB
    const validFiles: ImagePreview[] = [];
    const rejectedFileNames: string[] = [];
    const remainingSlots = MAX_FILES - uploadedImages.length;

    if (remainingSlots <= 0) {
      alert(`Je mag maximaal ${MAX_FILES} foto's uploaden.`);
      e.target.value = "";
      return;
    }

    const filesToProcess = Math.min(files.length, remainingSlots);

    if (files.length > remainingSlots) {
      alert(`Je hebt te veel foto's gekozen. Alleen de eerste ${remainingSlots} foto('s) zijn toegevoegd (maximaal ${MAX_FILES} in totaal).`);
    }

    for (let i = 0; i < filesToProcess; i++) {
      const file = files[i];
      if (file.size > maxSizeBytes) {
        rejectedFileNames.push(file.name);
      } else {
        validFiles.push({
          file,
          previewUrl: URL.createObjectURL(file) // Maakt lokale thumbnail URL
        });
      }
    }

    if (rejectedFileNames.length > 0) {
      alert(`De volgende foto('s) zijn groter dan 5MB en zijn overgeslagen:\n- ${rejectedFileNames.join('\n- ')}`);
    }

    if (validFiles.length > 0) {
      setUploadedImages((prev) => [...prev, ...validFiles]);
    }

    e.target.value = "";
  };

  const removeImage = (indexToRemove: number) => {
    setUploadedImages((prev) => {
      // Geheugen netjes vrijmaken van de verwijderde thumbnail
      URL.revokeObjectURL(prev[indexToRemove].previewUrl);
      return prev.filter((_, i) => i !== indexToRemove);
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const formData = new FormData(e.currentTarget);
    
    // Voeg alleen de echte File-objecten toe aan FormData
    uploadedImages.forEach((item) => {
      formData.append("image_files", item.file);
    });

    const result = await voegTrailerToe(formData);
    
    if (result?.error) {
      setErrorMessage(result.error);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px", maxWidth: "450px" }}>
      
      {/* Rode foutbalk als de server een fout teruggeeft */}
      {errorMessage && (
        <div style={{ padding: "12px", background: "#fef2f2", border: "1px solid #f87171", color: "#991b1b", borderRadius: "6px", fontSize: "14px" }}>
          ⚠️ {errorMessage}
        </div>
      )}

      <input name="title" placeholder="Titel van de advertentie" className="border p-2 rounded" required />
      <textarea name="description" placeholder="Omschrijving (max 2000 tekens)" maxLength={2000} rows={4} className="border p-2 rounded" required />
      <input name="price" type="number" step="0.01" min={0} placeholder="Prijs (€)" className="border p-2 rounded" required />
      
      <select name="brand_id" className="border p-2 rounded" required>
        <option value="">-- Kies een merk --</option>
        {brands?.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>

      <select name="category_id" className="border p-2 rounded" required>
        <option value="">-- Kies een categorie --</option>
        {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>

      <select name="type_id" className="border p-2 rounded" required>
        <option value="">-- Kies een type --</option>
        {types?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>

      <select name="spring_id" className="border p-2 rounded" required>
        <option value="">-- Type vering --</option>
        {springs?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>

      <select name="brake_id" className="border p-2 rounded" required>
        <option value="">-- Type remmen --</option>
        {brakes?.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>

      <label style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
        <small>Datum eerste toelating:</small>
        <input name="first_registration" type="date" max={new Date().toISOString().split("T")[0]} className="border p-2 rounded" required />
      </label>
      
      <input name="axis_configuration" type="number" min={1} max={10} placeholder="Aantal assen (1 - 10)" className="border p-2 rounded" required />

      {/* Nieuw: Gewichten (optioneel volgens je SQL schema) */}
      <div style={{ display: "flex", gap: "10px" }}>
        <input name="empty_weight_kg" type="number" min={0} max={100000} placeholder="Leeggewicht (kg)" className="border p-2 rounded w-full" />
        <input name="loading_weight_kg" type="number" min={0} max={100000} placeholder="Laadvermogen (kg)" className="border p-2 rounded w-full" />
      </div>

      {/* Nieuw: Opties / Features (Checkboxes) */}
      {features && features.length > 0 && (
        <fieldset style={{ border: "1px solid #e2e8f0", padding: "10px", borderRadius: "6px" }}>
          <legend style={{ fontSize: "14px", fontWeight: "bold", padding: "0 5px" }}>Extra opties</legend>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {features.map((feat) => (
              <label key={feat.id} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", cursor: "pointer" }}>
                <input type="checkbox" name="features" value={feat.id} />
                {feat.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      
      {/* Foto Upload */}
      <label style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
        <strong>Kies foto's (meerdere toegestaan):</strong>
        <input 
          type="file" 
          accept="image/jpeg, image/png, image/webp" 
          multiple 
          required={uploadedImages.length === 0}
          onChange={handleFileChange}
        />
        <small style={{ color: "#666" }}>Max 5MB per foto (JPG, PNG of WebP).</small>
      </label>
     
      {/* Groene box met echte Thumbnails */}
      {uploadedImages.length > 0 && (
        <div style={{ padding: "12px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "6px" }}>
          <p style={{ color: "#166534", fontWeight: "bold", margin: "0 0 10px 0", fontSize: "14px" }}>
            📸 {uploadedImages.length} {uploadedImages.length === 1 ? 'foto klaar' : 'foto\'s klaar'} voor upload:
          </p>
          
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
            {uploadedImages.map((item, index) => (
              <div key={index} style={{ position: "relative", border: "1px solid #cbd5e1", borderRadius: "4px", overflow: "hidden", background: "#fff" }}>
                {/* De daadwerkelijke afbeelding */}
                <img 
                  src={item.previewUrl} 
                  alt={item.file.name} 
                  style={{ width: "100%", height: "80px", objectFit: "cover", display: "block" }} 
                />
                
                {/* Badge voor de eerste foto */}
                {index === 0 && (
                  <span style={{ position: "absolute", top: "4px", left: "4px", background: "#166534", color: "white", fontSize: "10px", padding: "2px 5px", borderRadius: "3px" }}>
                    Hoofdfoto
                  </span>
                )}

                {/* Verwijder knop */}
                <button 
                  type="button" 
                  onClick={() => removeImage(index)}
                  style={{ width: "100%", background: "#fee2e2", color: "#991b1b", border: "none", padding: "4px", fontSize: "11px", cursor: "pointer", fontWeight: "bold" }}
                >
                  Verwijder
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <button 
        type="submit" 
        disabled={isSubmitting}
        style={{ 
          padding: "12px", 
          background: isSubmitting ? "#94a3b8" : "#2563eb", 
          color: "white", 
          border: "none", 
          borderRadius: "6px", 
          cursor: isSubmitting ? "not-allowed" : "pointer",
          fontWeight: "bold"
        }}
      >
        {isSubmitting ? "Bezig met uploaden..." : "Advertentie opslaan"}
      </button>
    </form>
  )
}
