/** ["Maquillaje", "Peinado", "Uñas"] → "Maquillaje, Peinado y Uñas" */
export const unirLista = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`

/** true si un texto enriquecido del panel tiene algo escrito (uno recién creado trae solo un párrafo vacío) */
export const tieneTexto = (contenido?: { root?: unknown } | null) => {
  const recorrer = (nodo: unknown): boolean => {
    const n = nodo as { text?: string; children?: unknown[] }
    if (typeof n.text === 'string' && n.text.trim()) return true
    return (n.children ?? []).some(recorrer)
  }
  return Boolean(contenido?.root && recorrer(contenido.root))
}

/** Recorta un texto sin cortar palabras, agregando "…" si hace falta (para descripciones SEO) */
export const recortar = (texto: string, maximo: number) => {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  if (limpio.length <= maximo) return limpio
  const corte = limpio.slice(0, maximo - 1)
  return `${corte.slice(0, corte.lastIndexOf(' ')).replace(/[,.;:]$/, '')}…`
}
