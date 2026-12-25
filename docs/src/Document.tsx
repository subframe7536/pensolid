import { HydrationScript } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { themeScript } from 'pensolid/ui'

export default function Document(props: { children?: JSX.Element }): JSX.Element {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <script>{themeScript}</script>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  )
}
