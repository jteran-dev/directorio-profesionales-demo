import React from 'react'

/**
 * Antispam sin captcha: la hora en que se abrió el formulario y un campo trampa que las
 * personas no ven. El servidor los revisa con `pareceRobot` (utilities/limiteEnvios).
 */
export const CamposAntispam: React.FC<{ inicio: number }> = ({ inicio }) => (
  <>
    <input name="inicio" type="hidden" value={inicio} />
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        No completar este campo
        <input autoComplete="off" name="sitio_web" tabIndex={-1} type="text" />
      </label>
    </div>
  </>
)
