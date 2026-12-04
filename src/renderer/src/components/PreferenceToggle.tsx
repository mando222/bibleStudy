import { createContext, forwardRef, useContext, type InputHTMLAttributes, type ReactNode } from 'react'

const PhoneToggleContext = createContext(false)

/** Use switch presentation for binary preferences in the phone shell, including its dialogs. */
export function PhoneToggleProvider({ children }: { children: ReactNode }) {
  return <PhoneToggleContext.Provider value>{children}</PhoneToggleContext.Provider>
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'aria-checked'>

/** A native checkbox keeps label activation, focus, keyboard handling, and form behavior intact.
 * Only binary preferences belong here; mixed selections must remain ordinary checkboxes. */
const PreferenceToggle = forwardRef<HTMLInputElement, Props>(function PreferenceToggle(
  { className, disabled, ...props }, ref
) {
  const phone = useContext(PhoneToggleContext)
  if (!phone) return <input {...props} ref={ref} type="checkbox" disabled={disabled} className={className} />

  return <span className="phone-toggle" data-disabled={disabled ? '' : undefined}>
    <input {...props} ref={ref} type="checkbox" role="switch" disabled={disabled}
      className={['phone-toggle-input', className].filter(Boolean).join(' ')} />
    <span className="phone-toggle-track" aria-hidden="true"><span className="phone-toggle-thumb" /></span>
  </span>
})

export default PreferenceToggle
