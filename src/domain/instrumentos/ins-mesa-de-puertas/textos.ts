/** Cómo se dicen en la mesa las tensiones, las piezas y lo que cambia. */
import { bitDe, TENSIONES, type Bit, type Lectura } from '../../circuitos/conduccion.ts';
import { esInterruptor, RESISTENCIA, type Cajon, type ClaseDeInterruptor } from '../../circuitos/red.ts';

export const voltios = (mv: number): string => `${String(mv / 1000).replace('.', ',')} V`;

/** «3,3 V, un 1», «2,6 V, un 1 flojo», «0 V, un 0 que nadie sujeta», «en corto». */
export function decirLectura(lectura: Lectura | undefined): string {
  const mv = lectura?.mv ?? null;
  if (lectura?.estado === 'en-corto') return 'en corto';
  if (lectura === undefined || mv === null) return lectura?.estado === 'al-aire' ? 'al aire' : 'no se sabe';
  const bit = bitDe(lectura);
  const alAire = lectura.estado === 'al-aire' ? ' que nadie sujeta' : '';
  if (bit === null) return `${voltios(mv)}, ni 0 ni 1${alAire}`;
  const entero = mv === (bit === 1 ? TENSIONES.vdd : 0);
  return `${voltios(mv)}, un ${bit}${entero ? '' : ' flojo'}${alAire}`;
}

/** Un hilo que ha dejado de estar suelto y todavía no tiene un valor. */
export const NO_SE_SABE = 'depende de algo que aún no se sabe';

/** Lo que le ha pasado a un hilo, para decirlo detrás de su nombre: «sube a 1», «se queda al aire». */
export function decirCambio(antes: Lectura | undefined, ahora: Lectura | undefined): string {
  if (ahora?.estado === 'en-corto') return 'queda en corto';
  if (ahora?.estado === 'al-aire')
    return ahora.mv === null ? 'queda al aire' : `queda al aire y guarda ${voltios(ahora.mv)}`;
  const mv = ahora?.mv ?? null;
  if (mv === null) return (antes?.mv ?? null) === null ? NO_SE_SABE : 'deja de saberse qué vale';
  if (antes?.estado === 'al-aire' && antes.mv === mv) return `ya no está al aire y sigue en ${voltios(mv)}`;
  const bit = bitDe(ahora);
  if (bit === null) return `pasa a ${voltios(mv)}, que no es ni 0 ni 1`;
  if (bit === bitDe(antes)) return `sigue valiendo ${bit}, ahora con ${voltios(mv)}`;
  const entero = mv === (bit === 1 ? TENSIONES.vdd : 0);
  return `${bit === 1 ? 'sube' : 'baja'} a ${bit}${entero ? '' : `, pero flojo: ${voltios(mv)}`}`;
}

const NOMBRES_DE_INTERRUPTOR: Readonly<Record<ClaseDeInterruptor, string>> = {
  nmos: 'nMOS',
  pmos: 'pMOS',
  trabajo: 'Contacto de trabajo',
  reposo: 'Contacto de reposo',
};

export function nombreDeClase(clase: string, cajon: Cajon): string {
  if (esInterruptor(clase)) return NOMBRES_DE_INTERRUPTOR[clase];
  if (clase === RESISTENCIA) return 'Resistencia';
  return cajon[clase]?.nombre ?? clase;
}

/** Un bit dentro de una fila de ceros y unos. La x es la de los manuales: ahí no se sabe qué hay. */
export const cifra = (bit: Bit | null | undefined): string => String(bit ?? 'x');

/** «`a`, `b` y `c`», y «`x` e `y`», que se lee «equis e i griega». */
export function enumerar(nombres: readonly string[]): string {
  const ultimo = nombres.at(-1) ?? '';
  if (nombres.length < 2) return ultimo;
  return `${nombres.slice(0, -1).join(', ')} ${/^`[iy]`/u.test(ultimo) ? 'e' : 'y'} ${ultimo}`;
}
