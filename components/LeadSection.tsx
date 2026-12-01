import LeadForm from '@/components/LeadForm'
import SectionHeading from '@/components/SectionHeading'
import WhatsAppDemo from '@/components/WhatsAppDemo'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { whatsappMessage } from '@/lib/leads/whatsapp'

type Props = {
  locale: Locale
  development: { slug: string; name: string }
  unitId?: string
  dict: Pick<Dictionary, 'lead'>
}

export default function LeadSection({ locale, development, unitId, dict }: Props) {
  return (
    <div className="grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
      <div className="flex flex-col gap-8">
        <div>
          <SectionHeading title={dict.lead.title} />
          <p className="mt-6 text-lg text-muted">{dict.lead.intro}</p>
        </div>
        <WhatsAppDemo message={whatsappMessage({ development: development.name, unitId, locale })} dict={dict} />
      </div>
      <LeadForm locale={locale} development={development.slug} unitId={unitId} dict={dict} />
    </div>
  )
}
