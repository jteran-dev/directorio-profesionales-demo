import { cn } from '@/utilities/ui'

/** Campo blanco del Figma ("Nombre", "Correo electrónico"...): borde suave, esquinas de 15px */
export const estiloCampo = (conError?: boolean) =>
  cn(
    'h-[52px] w-full rounded-[15px] border bg-white px-5 font-cuerpo text-[18px] font-medium text-muac-negro outline-none transition-colors placeholder:text-[#6d6e70] focus:border-muac-negro focus-visible:ring-2 focus-visible:ring-muac-azul/40 md:h-[58px] md:text-[21px]',
    conError ? 'border-[#c0262d]' : 'border-muac-negro/30',
  )

/** Cuadro del mensaje (Figma: 160px de alto); se puede agrandar hacia abajo */
export const estiloAreaTexto = (conError?: boolean) =>
  cn(
    'block h-[140px] w-full resize-y rounded-[15px] border bg-white px-5 py-4 font-cuerpo text-[18px] font-medium leading-[1.4] text-muac-negro outline-none transition-colors placeholder:text-[#6d6e70] focus:border-muac-negro focus-visible:ring-2 focus-visible:ring-muac-azul/40 md:h-[160px] md:py-[17px] md:text-[21px]',
    conError ? 'border-[#c0262d]' : 'border-muac-negro/30',
  )

/** Mensaje de error bajo un campo */
export const estiloError = 'mt-2 pl-2 font-cuerpo text-[15px] font-medium text-[#c0262d] md:text-[16px]'
