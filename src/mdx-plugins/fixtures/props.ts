export interface ButtonProps {
  /** Text on the button. */
  label: string
  /**
   * Visual style.
   * @default 'solid'
   */
  variant?: 'solid' | 'ghost'
  /** @deprecated Use `variant`. */
  ghost?: boolean
  onClick?: (event: MouseEvent) => void
}

export type { ButtonProps as AliasProps }
