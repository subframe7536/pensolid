import type { JSX } from '@solidjs/web'
import { createSignal, onSettled } from 'solid-js'

import { useI18n } from './i18n'

export const THEME_STORAGE_KEY = 'pensolid-theme'

export type Theme = 'light' | 'dark'

/**
 * Inline script for `<head>` that applies the stored or preferred theme before
 * the first paint, so prerendered pages don't flash.
 */
export const themeScript = `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var t=s==='dark'||s==='light'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var d=document.documentElement;d.classList.toggle('dark',t==='dark');d.style.colorScheme=t}catch(e){}})()`

function readTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function applyTheme(theme: Theme): void {
  const el = document.documentElement
  el.classList.toggle('dark', theme === 'dark')
  el.style.colorScheme = theme
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage can be unavailable (private mode); the class still applies.
  }
}

export function ThemeToggle(props: { class?: string }): JSX.Element {
  // Starts as `light` on both server and client so hydration matches; the real
  // value is read after mount.
  const i18n = useI18n()
  const [theme, setTheme] = createSignal<Theme>('light')
  onSettled(() => {
    setTheme(readTheme())
  })

  return (
    <button
      type="button"
      class={['ps-icon-btn', props.class]}
      aria-label={i18n.text().toggleTheme}
      data-theme={theme()}
      onClick={() => {
        const next = theme() === 'dark' ? 'light' : 'dark'
        applyTheme(next)
        setTheme(next)
      }}
    >
      <span class="ps-icon-sun" aria-hidden="true" />
      <span class="ps-icon-moon" aria-hidden="true" />
    </button>
  )
}
