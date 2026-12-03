import { withSupabase } from 'npm:@supabase/server@1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const allowedPresets = new Set([
  'classic-chrome', 'tide-matte', 'portra-400', 'velvia', 'cinema-2383',
  'cinestill-800t', 'solar-halo', 'mist-glow', 'classic-neg', 'apex-3d', 'cyberpunk'
])

const recipeSchema = {
  type: 'object', additionalProperties: false, required: ['summary', 'ideas'],
  properties: {
    summary: { type: 'string' },
    ideas: { type: 'array', minItems: 3, maxItems: 4, items: {
      type: 'object', additionalProperties: false,
      required: ['title', 'rationale', 'presetId', 'intensity', 'fxGlow', 'fxMotionBlur', 'fxHdr', 'fxFilm', 'fxGrain', 'fxDream', 'fxDoubleExp', 'subjectPop', 'skyDrama', 'ortonGlow'],
      properties: {
        title: { type: 'string' }, rationale: { type: 'string' }, presetId: { type: 'string' }, intensity: { type: 'number' },
        fxGlow: { type: 'number' }, fxMotionBlur: { type: 'number' }, fxHdr: { type: 'number' }, fxFilm: { type: 'number' },
        fxGrain: { type: 'number' }, fxDream: { type: 'number' }, fxDoubleExp: { type: 'number' },
        subjectPop: { type: 'number' }, skyDrama: { type: 'number' }, ortonGlow: { type: 'number' }
      }
    }}
  }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)
    const apiKey = Deno.env.get('OPENAI_API_KEY') || Deno.env.get('openAI_api_key')
    if (!apiKey) return json({ error: 'Falta configurar OPENAI_API_KEY en Supabase.' }, 503)

    try {
      const body = await req.json()
      const mediaType = body?.mediaType === 'video' ? 'video' : 'photo'
      const frames = Array.isArray(body?.frames) ? body.frames.slice(0, 6) : []
      if (!frames.length || frames.some((x: unknown) => typeof x !== 'string' || !x.startsWith('data:image/jpeg;base64,'))) {
        return json({ error: 'Envía entre 1 y 6 fotogramas JPEG.' }, 400)
      }
      if (frames.some((x: string) => x.length > 1_500_000)) return json({ error: 'Reduce el tamaño de los fotogramas.' }, 413)

      const content: Record<string, unknown>[] = [{ type: 'input_text', text:
        `Actúa como editor fotográfico y colorista sénior. Analiza esta ${mediaType === 'video' ? 'secuencia de fotogramas del mismo vídeo' : 'fotografía'} y propone 3 o 4 tratamientos artísticos diferentes, coherentes con el contenido y técnicamente moderados. Escribe los títulos, el resumen y las razones en español. Incluye una opción fiel/natural y otras creativas cuando encajen. Para vídeo prioriza consistencia entre fotogramas. No inventes detalles; evita recortar, añadir texto o logos, o cambiar identidades. Devuelve valores de receta dentro de 0..1, salvo fxGrain entre -1 y 1. Usa exclusivamente presets permitidos: ${Array.from(allowedPresets).join(', ')}. Devuelve JSON según el esquema.` }]
      frames.forEach((image_url: string) => content.push({ type: 'input_image', image_url, detail: 'high' }))

      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: Deno.env.get('OPENAI_MODEL') || 'gpt-4.1-mini', input: [{ role: 'user', content }], text: { format: { type: 'json_schema', name: 'bluedot_edit_recipes', strict: true, schema: recipeSchema } }, max_output_tokens: 1200 })
      })
      const payload = await response.json()
      if (!response.ok) return json({ error: payload?.error?.message || 'OpenAI no pudo analizar el contenido.' }, 502)
      const output = payload.output?.flatMap((item: any) => item.content || []).find((item: any) => item.type === 'output_text')?.text
      if (!output) return json({ error: 'La IA no devolvió recetas.' }, 502)
      const result = JSON.parse(output)
      result.ideas = result.ideas.map((idea: any) => ({ ...idea,
        presetId: allowedPresets.has(idea.presetId) ? idea.presetId : 'classic-chrome',
        intensity: Math.max(0, Math.min(1, idea.intensity)),
        ...Object.fromEntries(['fxGlow','fxMotionBlur','fxHdr','fxFilm','fxDream','fxDoubleExp','subjectPop','skyDrama','ortonGlow'].map((key) => [key, Math.max(0, Math.min(1, idea[key]))])),
        fxGrain: Math.max(-1, Math.min(1, idea.fxGrain))
      }))
      return json(result)
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : 'Error al analizar.' }, 400)
    }
  }),
}
