import { getContentRepository } from '@/lib/content'
import { floorPlanSvg } from '@/lib/floor-plan/svg'

// Planos como archivos SVG generados en el build: /floor-plans/<desarrollo>/<prototipo>.svg
export const dynamic = 'force-static'
export const dynamicParams = false

export async function generateStaticParams() {
  const developments = await getContentRepository().listDevelopments()
  return developments.flatMap((d) => d.unitTypes.map((t) => ({ slug: d.slug, file: `${t.id}.svg` })))
}

type Context = { params: Promise<{ slug: string; file: string }> }

export async function GET(_request: Request, { params }: Context) {
  const { slug, file } = await params
  const dev = await getContentRepository().getDevelopment(slug)
  const type = dev?.unitTypes.find((t) => `${t.id}.svg` === file)
  if (!type) return new Response('Not found', { status: 404 })
  return new Response(floorPlanSvg(type.rooms), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=31536000, immutable' },
  })
}
