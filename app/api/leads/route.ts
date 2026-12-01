import { getContentRepository } from '@/lib/content'
import { demoSink, handleLead } from '@/lib/leads/handle'

// Demo: valida y descarta (demoSink). En un sitio real aquí se conectaría un CRM o un correo.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }
  const res = await handleLead(body, { repository: getContentRepository(), sink: demoSink })
  return Response.json(res.body, { status: res.status })
}
