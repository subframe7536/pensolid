import type { JSX } from '@solidjs/web'
import { Show, createSignal, onCleanup } from 'solid-js'

export interface CodeBlockProps {
  /** Highlighted HTML from the code plugin. */
  html?: string
  /** Raw code, copied by the copy button. */
  code?: string
  lang?: string
  title?: string
  /** Show the copy button. @default true */
  allowCopy?: boolean
  children?: JSX.Element
}

/** Copies the text returned by `getText` (called on click). */
export function CopyButton(props: { getText: () => string }): JSX.Element {
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  return (
    <button
      type="button"
      class="ps-codeblock-copy"
      aria-label={copied() ? 'Copied' : 'Copy code'}
      data-copied={copied() ? '' : undefined}
      onClick={() => {
        void navigator.clipboard.writeText(props.getText()).then(() => {
          setCopied(true)
          clearTimeout(timer)
          timer = setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      <span class="ps-icon-copy" aria-hidden="true" />
      <span class="ps-icon-check" aria-hidden="true" />
    </button>
  )
}

/** Code block rendered by the code plugin, like `CodeBlock` in `fumadocs-ui`. */
export function CodeBlock(props: CodeBlockProps): JSX.Element {
  let body: HTMLDivElement | undefined
  // Copy what is displayed: Shiki strips `[!code ...]` notation comments.
  const text = (): string =>
    (body?.querySelector('pre')?.textContent ?? props.code ?? '').replaceAll(/[ \t]+$/gm, '')
  return (
    <figure class="ps-codeblock" data-lang={props.lang}>
      <Show when={props.title}>
        {(title) => <figcaption class="ps-codeblock-title">{title()}</figcaption>}
      </Show>
      <div class="ps-codeblock-body" ref={(el) => (body = el)}>
        <Show
          when={props.html}
          fallback={
            <Show when={props.code !== undefined} fallback={props.children}>
              <pre>
                <code>{props.code}</code>
              </pre>
            </Show>
          }
        >
          {/* Build-time Shiki output from the code plugin, not user input. */}
          {/* oxlint-disable-next-line subf/solid-no-innerhtml */}
          {(html) => <div class="ps-codeblock-html" innerHTML={html()} />}
        </Show>
      </div>
      <Show when={props.allowCopy !== false}>
        <CopyButton getText={text} />
      </Show>
    </figure>
  )
}
