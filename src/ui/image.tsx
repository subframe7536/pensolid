import '@solidjs/image/style.css'

import { SolidImage } from '@solidjs/image'
import type { SolidImageProps, SolidImageVariant } from '@solidjs/image'
import type { JSX } from '@solidjs/web'
import { Dialog } from 'brace-ui/dialog'
import { Show, createMemo } from 'solid-js'

export type ImageData = Pick<SolidImageProps<unknown>, 'src' | 'transformer'>

export interface ImageProps {
  /** An `./image.png?image` import (the image plugin passes it for Markdown images). */
  image: ImageData
  alt: string
  /** Shown as a caption. */
  title?: string
  /** `sizes` attribute. Defaults to the article width. */
  sizes?: string
  /** Load right away (for images above the fold). */
  eager?: boolean
  /** Open a larger view on click. @default true */
  zoom?: boolean
}

/** Widest variant of the format the `<img>` falls back to, for the zoomed view. */
function largestUrl(image: ImageData): string {
  const variants = image.transformer?.transform(image.src)
  const list: Array<SolidImageVariant> = Array.isArray(variants)
    ? variants
    : variants
      ? [variants]
      : []
  const fallbackType = list.at(-1)?.type
  const sameType = list.filter((variant) => variant.type === fallbackType)
  const widest = sameType.toSorted((a, b) => b.width - a.width)[0]
  return widest?.path ?? image.src.source
}

/**
 * Responsive image from `@solidjs/image` with an optional zoom dialog, like
 * `ImageZoom` in `fumadocs-ui`.
 */
export function Image(props: ImageProps): JSX.Element {
  const sizes = (): string => props.sizes ?? '(max-width: 768px) 100vw, 768px'
  const zoomUrl = createMemo(() => largestUrl(props.image))
  const picture = (): JSX.Element => (
    <SolidImage
      src={props.image.src}
      transformer={props.image.transformer}
      alt={props.alt}
      sizes={sizes()}
      eager={props.eager}
    />
  )

  return (
    <figure class="ps-image">
      <Show when={props.zoom !== false} fallback={picture()}>
        <Dialog.Root>
          <Dialog.Trigger class="ps-image-trigger" aria-label={`Zoom image: ${props.alt}`}>
            {picture()}
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop class="ps-dialog-backdrop" />
            <Dialog.Viewport class="ps-image-zoom-viewport">
              <Dialog.Popup class="ps-image-zoom">
                <Dialog.Close class="ps-image-zoom-close" aria-label="Close">
                  <img src={zoomUrl()} alt={props.alt} class="ps-image-zoom-img" />
                </Dialog.Close>
              </Dialog.Popup>
            </Dialog.Viewport>
          </Dialog.Portal>
        </Dialog.Root>
      </Show>
      <Show when={props.title}>
        <figcaption class="ps-image-caption">{props.title}</figcaption>
      </Show>
    </figure>
  )
}
