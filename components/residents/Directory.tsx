import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { CONTACTS, DOCUMENTS, RULES } from '@/lib/residents/directory-data'

type Props = { locale: Locale; dict: Dictionary['residents']['directory'] }

/** Contenido estático: contactos, reglamento resumido y documentos simulados. */
export default function Directory({ locale, dict }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-14">
      <section aria-labelledby="directory-contacts">
        <h2 id="directory-contacts" className="font-display text-3xl">
          {dict.contactsTitle}
        </h2>
        <p className="mt-2 text-xs text-muted">{dict.demoPhones}</p>
        <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {CONTACTS.map((contact) => (
            <li key={contact.id} className="flex min-w-0 flex-col bg-black p-5 md:p-6">
              <h3 className="font-display text-xl text-accent">{contact.name[locale]}</h3>
              <p className="mt-1 text-sm text-muted">{contact.role[locale]}</p>
              <p className="mt-3 text-xs text-muted">
                {dict.hours}: {contact.hours[locale]}
              </p>
              <a
                href={contact.phone}
                aria-label={fill(dict.callNamed, { name: contact.name[locale] })}
                className="mt-4 inline-block self-start border border-line px-4 py-2 text-sm hover:border-accent hover:text-accent"
              >
                {dict.call} · {contact.phoneLabel}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="directory-rules">
        <h2 id="directory-rules" className="font-display text-3xl">
          {dict.rulesTitle}
        </h2>
        <p className="mt-2 text-xs text-muted">{dict.rulesNote}</p>
        <div className="mt-6 flex flex-col gap-px border border-line bg-line">
          {RULES.map((section) => (
            <details key={section.id} className="group bg-black">
              <summary className="cursor-pointer p-4 font-display text-xl hover:text-accent md:p-5">{section.title[locale]}</summary>
              <ul className="list-disc space-y-2 px-9 pb-5 text-sm leading-relaxed text-muted md:px-10">
                {section.items.map((item) => (
                  <li key={item.en}>{item[locale]}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="directory-documents">
        <h2 id="directory-documents" className="font-display text-3xl">
          {dict.documentsTitle}
        </h2>
        <p className="mt-2 text-xs text-muted">{dict.documentsNote}</p>
        <ul className="mt-6 flex flex-col gap-px border border-line bg-line">
          {DOCUMENTS.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 bg-black p-4 md:p-5">
              <span className="min-w-0">
                <span className="block break-words">{doc.name[locale]}</span>
                <span className="block text-xs text-muted">{doc.detail[locale]}</span>
              </span>
              <span className="border border-line px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.15em] text-muted">{dict.unavailable}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
