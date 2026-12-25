export interface I18nConfig<Languages extends string = string> {
  /** Every supported language code, e.g. `['en', 'zh']`. */
  languages: ReadonlyArray<Languages>
  defaultLanguage: Languages
  /**
   * How a file declares its language:
   * - `dot`: `page.zh.mdx`, `meta.zh.json` (files without a suffix are the default language)
   * - `dir`: `zh/page.mdx`, `zh/meta.json`
   *
   * @default 'dot'
   */
  parser?: 'dot' | 'dir'
  /**
   * When URLs leave out the language prefix:
   * - `default-locale`: only for the default language (`/docs`, `/zh/docs`)
   * - `always`: never prefix (languages need another way to differ)
   * - `never`: always prefix (`/en/docs`, `/zh/docs`)
   *
   * @default 'default-locale'
   */
  hideLocale?: 'default-locale' | 'always' | 'never'
  /**
   * Show the default-language page when a translation is missing.
   * @default true
   */
  fallback?: boolean
}

/** Declares the i18n config shared by `loader()`, routes and the UI. */
export function defineI18n<const Languages extends string>(
  config: I18nConfig<Languages>,
): I18nConfig<Languages> {
  return config
}

/**
 * Splits a content path into its language and the language-free path.
 * Returns `undefined` as language for files that use the default language.
 */
export function parseLanguage(
  path: string,
  config: Pick<I18nConfig, 'languages' | 'parser'>,
): { language?: string; path: string } {
  if (config.parser === 'dir') {
    const [first, ...rest] = path.split('/')
    if (first && rest.length > 0 && config.languages.includes(first)) {
      return { language: first, path: rest.join('/') }
    }
    return { path }
  }
  // `name.lang.ext` → `name.ext`
  const match = /^(?<base>.*?)\.(?<lang>[^./]+)(?<ext>\.[^./]+)$/.exec(path)
  const lang = match?.groups?.lang
  if (match?.groups && lang && config.languages.includes(lang)) {
    return { language: lang, path: `${match.groups.base}${match.groups.ext}` }
  }
  return { path }
}

/** Whether URLs for `language` carry a `/lang` prefix. */
export function hasLocalePrefix(language: string, config: I18nConfig): boolean {
  const hide = config.hideLocale ?? 'default-locale'
  if (hide === 'always') {
    return false
  }
  return hide === 'never' || language !== config.defaultLanguage
}

/** Language of a pathname from its first segment, or the default language. */
export function getLocaleFromPath(pathname: string, config: I18nConfig): string {
  const first = pathname.split('/').find(Boolean)
  return first && config.languages.includes(first) ? first : config.defaultLanguage
}

/**
 * Rewrites a pathname to another language: swaps, adds or removes the
 * `/lang` prefix following `hideLocale`.
 */
export function localizePath(pathname: string, language: string, config: I18nConfig): string {
  const segments = pathname.split('/').filter(Boolean)
  if (segments[0] && config.languages.includes(segments[0])) {
    segments.shift()
  }
  if (hasLocalePrefix(language, config)) {
    segments.unshift(language)
  }
  return `/${segments.join('/')}`
}
