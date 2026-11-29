import { createClient } from '@/lib/supabase/server'
import { updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import FormulierComponent from './formcomponent'

export const instant = false 

async function voegTrailerToe(formData: FormData) {
  'use server'
  
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  if (authError || !user) {
    redirect('/auth/login')
  }

  // 1. Afbeeldingen vooraf valideren
  const rawFiles = formData.getAll('image_files') as File[]
  const validFiles = rawFiles.filter(file => file && file.size > 0)

  const MAX_FILES = 10
  const MAX_SIZE = 5 * 1024 * 1024 // 5MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

  if (validFiles.length > MAX_FILES) {
    return { error: `Je mag maximaal ${MAX_FILES} foto's per advertentie uploaden.` }
  }

  for (const file of validFiles) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { error: `Bestand ${file.name} heeft een ongeldig formaat. Gebruik JPG, PNG of WebP.` }
    }
    if (file.size > MAX_SIZE) {
      return { error: `Bestand ${file.name} is groter dan 5MB.` }
    }
  }

  // 2. Advertentie data verzamelen (inclusief de nieuwe gewichtsvelden)
  const loading_weight = formData.get('loading_weight_kg')
  const empty_weight = formData.get('empty_weight_kg')

  const { data: newAd, error: dbError } = await supabase
    .from('trailer_ad')
    .insert([{
       owner_id: user.id,
       title: formData.get('title') as string,
       description: formData.get('description') as string,
       price: Number(formData.get('price')),
       first_registration: formData.get('first_registration') as string,
       axis_configuration: Number(formData.get('axis_configuration')),
       loading_weight_kg: loading_weight ? Number(loading_weight) : null,
       empty_weight_kg: empty_weight ? Number(empty_weight) : null,
       category_id: (formData.get('category_id') as string) || null,
       type_id: (formData.get('type_id') as string) || null,
       spring_id: (formData.get('spring_id') as string) || null,
       brake_id: (formData.get('brake_id') as string) || null,
       brand_id: (formData.get('brand_id') as string) || null,
     }])
    .select()
    .single()

  if (dbError || !newAd) {
    return { error: 'Er ging iets mis bij het opslaan van de advertentie.' }
  }

  // 3. Geselecteerde features opslaan in de koppeltabel
  const featureIds = formData.getAll('features') as string[]
  if (featureIds.length > 0) {
    const featureRows = featureIds.map(id => ({
      trailer_ad_id: newAd.id,
      feature_id: id
    }))
    await supabase.from('trailer_ad_features').insert(featureRows)
  }

  // 4. Afbeeldingen uploaden in mappenstructuur
  
  let succesvolleUploads = 0

  for (let i = 0; i < validFiles.length; i++) {
    const file = validFiles[i]
    const fileExt = file.name.split('.').pop()
    const bestandsNaam = `${user.id}/${newAd.id}/${Date.now()}-${i}.${fileExt}`

// Zet het File-object om naar een ArrayBuffer (voorkomt veel uploadfouten in Node.js/Next.js)
    const arrayBuffer = await file.arrayBuffer()
    const buffer = new Uint8Array(arrayBuffer)

    const { error: storageError } = await supabase.storage
      .from('Trailer-images')
      .upload(bestandsNaam, buffer, {
        contentType: file.type,
        upsert: false
      })

    if (storageError) {
      await supabase.from('trailer_ad').delete().eq('id', newAd.id)
      return { error: `Storage fout: ${storageError.message}` }
    }

    const { data: publicUrlData } = supabase.storage
      .from('Trailer-images')
      .getPublicUrl(bestandsNaam)

    const { error: imgDbError } = await supabase
      .from('listing_images')
      .insert([{
        listing_id: newAd.id,
        image_url: publicUrlData.publicUrl,
        display_order: succesvolleUploads,
        is_primary: succesvolleUploads === 0
      }])

      if (imgDbError) {
      await supabase.storage.from('Trailer-images').remove([bestandsNaam])
      await supabase.from('trailer_ad').delete().eq('id', newAd.id)
      return { error: `Database fout (listing_images): ${imgDbError.message}` }
    }
      succesvolleUploads++
    
  }

  // Rollback als foto's zijn mislukt
  if (validFiles.length > 0 && succesvolleUploads === 0) {
    await supabase.from('trailer_ad').delete().eq('id', newAd.id)
    return { error: 'Het uploaden van de foto’s is mislukt. De advertentie is niet geplaatst.' }
  }

  updateTag('trailers-list')
  redirect('/')
}

export default async function CreatePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const lang = 'nl' // Pas dit eventueel dynamisch aan als je meertaligheid toevoegt

  const [
    { data: categoriesRaw },
    { data: typesRaw },
    { data: springsRaw },
    { data: brakesRaw },
    { data: brands },
    { data: featuresRaw }
  ] = await Promise.all([
    supabase.from('categories').select('id, name, categories_translations(visible_name)').eq('categories_translations.lang', lang),
    supabase.from('types').select('id, name, types_translations(visible_name)').eq('types_translations.lang', lang),
    supabase.from('springs').select('id, name, springs_translations(visible_name)').eq('springs_translations.lang', lang),
    supabase.from('brakes').select('id, name, brakes_translations(visible_name)').eq('brakes_translations.lang', lang),
    supabase.from('brands').select('id, name').order('name'),
    supabase.from('features').select('id, name, features_translations(visible_name)').eq('features_translations.lang', lang)
  ])

  // Zet de vertalingen om naar { id, name } en sorteer alfabetisch op de Nederlandse naam
  const formatOptions = (items: any[] | null, translationKey: string) => {
    if (!items) return []
    return items
      .map(item => ({
        id: item.id,
        name: item[translationKey]?.[0]?.visible_name || item.name
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  const categories = formatOptions(categoriesRaw, 'categories_translations')
  const types = formatOptions(typesRaw, 'types_translations')
  const springs = formatOptions(springsRaw, 'springs_translations')
  const brakes = formatOptions(brakesRaw, 'brakes_translations')
  const features = formatOptions(featuresRaw, 'features_translations')

  return (
    <div className="p-6" style={{ padding: "40px", fontFamily: "sans-serif" }}>
      <h1 className="text-2xl font-bold mb-4">Nieuwe Trailer Toevoegen</h1>
      
      <FormulierComponent 
        voegTrailerToe={voegTrailerToe}
        brands={brands}
        categories={categories}
        types={types}
        springs={springs}
        brakes={brakes}
        features={features}
      />
    </div>
  )
}
