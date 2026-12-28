import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Lang } from '../i18n'
import { LEGAL_CHROME, LEGAL_PATH, LEGAL_UPDATED, legalDate, type LegalId } from '../legal/pages'

// The page around a legal document, the same for all three and for both
// languages: the bar, the title, the date, the link to the other language and
// the way back home. The document itself is the <article>.
export function LegalShell({ id, lang, title, children }: { id: LegalId; lang: Lang; title: string; children: ReactNode }) {
  const c = LEGAL_CHROME[lang]
  const other: Lang = lang === 'en' ? 'es' : 'en'
  const home = lang === 'es' ? '/es' : '/'

  return (
    <div className="min-h-screen bg-white">
      <nav className="bg-gradient-to-r from-blue-600 to-purple-800 text-white py-6">
        <div className="container mx-auto px-6">
          <Link to={home} className="text-2xl font-bold hover:text-blue-200 transition">
            ✂️ BarbersBook
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-6 py-16 max-w-4xl">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">{title}</h1>
        <p className="text-gray-600 mb-2">{`${c.updated} ${legalDate(lang, LEGAL_UPDATED[id])}`}</p>
        <p className="mb-8">
          <Link to={LEGAL_PATH[id][other]} hrefLang={other} lang={other} className="text-blue-600 hover:underline">
            {c.other}
          </Link>
        </p>
        {c.notice && <p className="mb-8 border-l-4 border-blue-600 bg-blue-50 px-4 py-3 text-gray-700">{c.notice}</p>}

        <article className="prose prose-lg max-w-none">{children}</article>

        <div className="mt-12 pt-8 border-t">
          <Link to={home} className="text-blue-600 hover:text-blue-700 font-semibold">
            {c.back}
          </Link>
        </div>
      </div>
    </div>
  )
}
