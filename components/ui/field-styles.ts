/**
 * Shared field recipe (01 §4.2): elevated fill, 1px border, radius 12, min-height 48,
 * Atkinson 15px, placeholder text-muted, focus = brand-primary border + inset 1px (2px total,
 * no glow), error = error border. Used by Input, Textarea, SelectTrigger and any custom field
 * (date pickers, comboboxes) so every field looks the same.
 */
export const fieldBase = [
  'w-full min-w-0 rounded-sm border border-border bg-elevated px-3.5',
  'font-sans text-[15px] leading-[22px] text-text-primary placeholder:text-text-muted',
  'caret-brand-primary selection:bg-brand-primary-fill selection:text-text-on-accent',
  'transition-[border-color,box-shadow] duration-[160ms] outline-none',
  'focus-visible:border-brand-primary focus-visible:shadow-[inset_0_0_0_1px_var(--rv-brand-primary)] focus-visible:outline-none',
  'aria-invalid:border-error aria-invalid:focus-visible:shadow-[inset_0_0_0_1px_var(--rv-error)]',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ')
