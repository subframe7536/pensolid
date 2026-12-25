import { useLocation, useNavigate } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import { Menu } from 'brace-ui/menu'
import { For, Show, createContext, useContext } from 'solid-js'

import { localizePath } from '../source/i18n'
import type { I18nConfig } from '../source/i18n'

import { useLink, usePathname } from './base'

/** UI strings, like `translations` in Fumadocs' `RootProvider`. */
export interface Translations {
  search: string
  searchNoResult: string
  toc: string
  previousPage: string
  nextPage: string
  lastUpdate: string
  editOnGithub: string
  chooseLanguage: string
  toggleTheme: string
  openMenu: string
  closeMenu: string
  notFound: string
  notFoundDescription: string
  backToHome: string
}

export const defaultTranslations: Translations = {
  search: 'Search',
  searchNoResult: 'No results',
  toc: 'On this page',
  previousPage: 'Previous',
  nextPage: 'Next',
  lastUpdate: 'Last updated on',
  editOnGithub: 'Edit on GitHub',
  chooseLanguage: 'Choose a language',
  toggleTheme: 'Toggle theme',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  notFound: 'Page not found',
  notFoundDescription: 'The page you are looking for does not exist.',
  backToHome: 'Back to home',
}

export interface LocaleItem {
  locale: string
  /** Name shown in the language menu, e.g. `中文`. */
  name: string
}

export interface I18nProviderProps {
  /** Current language. */
  locale: string
  locales?: Array<LocaleItem>
  translations?: Partial<Translations>
  /** Used to rewrite URLs when switching languages. */
  config?: I18nConfig
  /** Custom language switch. Defaults to navigating to the same page in that language. */
  onLocaleChange?: (locale: string) => void
}

export interface I18nContextValue {
  locale: () => string | undefined
  locales: () => Array<LocaleItem>
  text: () => Translations
  setLocale: (locale: string) => void
}

export const I18nContext = createContext<I18nContextValue>({
  locale: () => undefined,
  locales: () => [],
  text: () => defaultTranslations,
  setLocale: () => {},
})

export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}

/** Provides translations and the language switch. Used by `RootProvider`. */
export function I18nProvider(props: {
  i18n?: I18nProviderProps
  children?: JSX.Element
}): JSX.Element {
  const navigate = useNavigate()
  const location = useLocation()
  const pathname = usePathname()
  const link = useLink()
  const value: I18nContextValue = {
    locale: () => props.i18n?.locale,
    locales: () => props.i18n?.locales ?? [],
    text: () => ({ ...defaultTranslations, ...props.i18n?.translations }),
    setLocale(locale) {
      const i18n = props.i18n
      if (!i18n) {
        return
      }
      if (i18n.onLocaleChange) {
        i18n.onLocaleChange(locale)
        return
      }
      const config: I18nConfig = i18n.config ?? {
        languages: (i18n.locales ?? []).map((item) => item.locale),
        defaultLanguage: i18n.locale,
        hideLocale: 'never',
      }
      navigate(`${link(localizePath(pathname(), locale, config))}${location.hash}`)
    },
  }
  return <I18nContext value={value}>{props.children}</I18nContext>
}

/** Header menu to switch languages. Renders nothing with fewer than two locales. */
export function LanguageToggle(props: { class?: string }): JSX.Element {
  const i18n = useI18n()
  const current = () => i18n.locales().find((item) => item.locale === i18n.locale())
  return (
    <Show when={i18n.locales().length > 1}>
      <Menu.Root>
        <Menu.Trigger
          class={['ps-icon-btn ps-language-toggle', props.class]}
          aria-label={i18n.text().chooseLanguage}
        >
          <span class="ps-icon-languages" aria-hidden="true" />
          <span class="ps-language-toggle-text">{current()?.name}</span>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner class="ps-menu-positioner" sideOffset={6} align="end">
            <Menu.Popup class="ps-menu">
              <For each={i18n.locales()}>
                {(item) => (
                  <Menu.Item
                    class="ps-menu-item"
                    data-ps-active={item.locale === i18n.locale() ? '' : undefined}
                    onClick={() => i18n.setLocale(item.locale)}
                  >
                    {item.name}
                  </Menu.Item>
                )}
              </For>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Show>
  )
}
