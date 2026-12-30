/** El formulario del capítulo, con las mismas quejas que `validos.hpp`, y las dos maneras de juntar sus comprobaciones. */
export const CAMPOS = ['nombre', 'edad', 'distancia', 'telefono'] as const;
export type Campo = (typeof CAMPOS)[number];
export type Formulario = Readonly<Record<Campo, string>>;

export const MANERAS = ['atadas', 'juntas'] as const;
export type Manera = (typeof MANERAS)[number];

/** Lo que se puede escribir en cada campo. Al tocarlo pasa al siguiente, y detrás de uno que está mal va uno que está bien. */
export const VALORES: Readonly<Record<Campo, readonly string[]>> = {
  nombre: ['', 'Ana'],
  edad: ['doce', '34', '12', '21'],
  distancia: ['420', '10', 'diez', '21'],
  telefono: ['60012', '600123456'],
};
export function elSiguiente(campo: Campo, escrito: string): string {
  const valores = VALORES[campo];
  return valores[(valores.indexOf(escrito) + 1) % valores.length] ?? escrito;
}

export const TOPES = { edad: [14, 99], distancia: [5, 42] } as const;
export const CIFRAS_DE_TELEFONO = 9;

function entre(que: string, escrito: string, [desde, hasta]: readonly [number, number]): string | null {
  if (!/^-?\d+$/u.test(escrito)) return `${que} no es un número`;
  const n = Number(escrito);
  return n < desde || n > hasta ? `${que} no puede ser ${escrito}` : null;
}
/** De qué se queja una comprobación, o `null` si el campo vale. */
export function quejaDe(campo: Campo, escrito: string): string | null {
  switch (campo) {
    case 'nombre':
      return escrito === '' ? 'falta el nombre' : null;
    case 'edad':
      return entre('la edad', escrito, TOPES.edad);
    case 'distancia':
      return entre('la distancia', escrito, TOPES.distancia);
    case 'telefono':
      return escrito.length === CIFRAS_DE_TELEFONO ? null : 'al teléfono le sobran o le faltan cifras';
  }
}

export type Como = 'por-mirar' | 'vale' | 'mal' | 'no-se-llama';
/** Cómo está la comprobación de un campo cuando ya se han mirado los `vistos` primeros. */
export function comoEsta(manera: Manera, formulario: Formulario, campo: Campo, vistos: number): Como {
  const lugar = CAMPOS.indexOf(campo);
  if (lugar >= vistos) return 'por-mirar';
  // Atadas, cada una está dentro de la función que recibe lo que ha dado la anterior.
  const anteriores = CAMPOS.slice(0, lugar);
  if (manera === 'atadas' && anteriores.some((otro) => quejaDe(otro, formulario[otro]) !== null))
    return 'no-se-llama';
  return quejaDe(campo, formulario[campo]) === null ? 'vale' : 'mal';
}

/** Los campos de los que se ha quejado una manera, en su orden. */
export const quejasDe = (
  manera: Manera,
  formulario: Formulario,
  vistos: number = CAMPOS.length,
): readonly Campo[] => CAMPOS.filter((campo) => comoEsta(manera, formulario, campo, vistos) === 'mal');

/** Cuántas veces hay que enviar el formulario si cada vez se arregla solo lo que han dicho. */
export function envios(manera: Manera, formulario: Formulario): number {
  const mal = quejasDe('juntas', formulario).length;
  if (mal === 0) return 1;
  return manera === 'atadas' ? mal + 1 : 2;
}
