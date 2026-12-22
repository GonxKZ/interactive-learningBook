/**
 * Qué caracteres lleva cada archivo de letra.
 *
 * El núcleo es lo que aparece en casi cualquier página: el español entero, su puntuación, las
 * comillas, los espacios finos y los pocos signos que la prosa técnica usa a diario. Se descarga
 * siempre. Las ampliaciones (latín de otras lenguas, griego, signos, dibujo de cajas) solo se
 * descargan en las páginas que las usan, gracias a `unicode-range`.
 */

type Parte = string | readonly [desde: number, hasta: number];

/** Puntos de código de un texto y de rangos cerrados, sin repetir. */
export function puntosDe(...partes: readonly Parte[]): ReadonlySet<number> {
  const puntos = new Set<number>();
  for (const parte of partes) {
    if (typeof parte === 'string') {
      for (const caracter of parte) puntos.add(caracter.codePointAt(0) ?? 0);
    } else {
      for (let codigo = parte[0]; codigo <= parte[1]; codigo++) puntos.add(codigo);
    }
  }
  return puntos;
}

export const NUCLEO = puntosDe(
  [0x20, 0x7e], // latín básico
  [0xa0, 0xff], // latín 1: tildes, ñ, ¿¡, «», ·, º, ª, espacio sin corte y guion opcional
  [0x2002, 0x200b], // espacios de ancho fijo, fino, de cifra y de ancho cero
  [0x2010, 0x2015], // guiones y rayas
  [0x2018, 0x201f], // comillas
  [0x2020, 0x2022], // cruces y topo
  [0x202f, 0x202f], // espacio fino sin corte, entre cifra y unidad
  '…‰′″‹›⁄€−→←↑↓≤≥≠≈',
);

const sinNucleo = (puntos: ReadonlySet<number>): ReadonlySet<number> =>
  new Set([...puntos].filter((codigo) => !NUCLEO.has(codigo)));

/**
 * Las ampliaciones, cada una en su archivo: una página con una sola letra griega no debe descargar
 * también el dibujo de cajas.
 */
export const AMPLIACIONES: ReadonlyMap<
  'europeo' | 'latin' | 'griego' | 'signos' | 'cajas',
  ReadonlySet<number>
> = new Map([
  [
    'europeo',
    puntosDe(
      [0x100, 0x17f], // latín ampliado A: nombres propios de otras lenguas europeas (Łukasiewicz, Erdős)
      [0x2b0, 0x2ff], // letras modificadoras
    ),
  ],
  [
    'latin',
    puntosDe(
      [0x180, 0x24f], // latín ampliado B
      [0x300, 0x36f], // diacríticos combinables
      [0x1e00, 0x1eff], // latín ampliado adicional
    ),
  ],
  ['griego', puntosDe([0x370, 0x3ff])],
  [
    'signos',
    sinNucleo(
      puntosDe(
        [0x2000, 0x206f], // resto de la puntuación general
        [0x2070, 0x209f], // superíndices y subíndices
        [0x20a0, 0x20cf], // monedas
        [0x2100, 0x218f], // letras y números con forma propia: ℓ, ℕ, ℝ, ⅓
        [0x2190, 0x23ff], // flechas, operadores y signos técnicos (⌈⌉, ⌘, ⏎)
        [0x2713, 0x2718], // marcas de verificación
        [0x27c0, 0x27ff], // ⟨⟩, ⟦⟧ y flechas largas
        [0x2900, 0x2aff], // más flechas y operadores
      ),
    ),
  ],
  [
    'cajas',
    puntosDe(
      [0x2400, 0x243f], // representación de caracteres de control: ␀, ␣
      [0x2500, 0x25ff], // dibujo de cajas, bloques y figuras geométricas
    ),
  ],
]);

/**
 * Exponentes y subíndices. Tienen que salir todos de la misma letra: si «¹» es de una y «⁷» de otra, en «10¹⁷» cada
 * cifra queda a una altura.
 */
export const EXPONENTES = puntosDe('¹²³', [0x2070, 0x2071], [0x2074, 0x208e], [0x2090, 0x209c]);

/** Descripción compacta para `unicode-range`: `U+41-5A, U+2013`. */
export function rangoUnicode(puntos: Iterable<number>): string {
  const ordenados = [...new Set(puntos)].sort((a, b) => a - b);
  if (ordenados.length === 0) throw new RangeError('Un conjunto vacío no tiene rango Unicode');
  const tramos: string[] = [];
  let desde = ordenados[0] ?? 0;
  let hasta = desde;
  const cerrar = (): void => {
    const hex = (codigo: number): string => codigo.toString(16).toUpperCase();
    tramos.push(desde === hasta ? `U+${hex(desde)}` : `U+${hex(desde)}-${hex(hasta)}`);
  };
  for (const codigo of ordenados.slice(1)) {
    if (codigo === hasta + 1) {
      hasta = codigo;
    } else {
      cerrar();
      desde = codigo;
      hasta = codigo;
    }
  }
  cerrar();
  return tramos.join(', ');
}
