/** Lo que se puede cambiar antes de empezar: la zona de los tres bloques, y todo lo de la escena libre. */
import type { Configuracion } from '#dominio/instrumentos/ins-texto-y-tiempo/motor.ts';
import type { Eleccion } from '#dominio/instrumentos/ins-texto-y-tiempo/programas.ts';
import type { Ajuste } from '../../laboratorio/vista.ts';

const LIBRE = 'libre';

/** Un ajuste de la escena libre en el que se elige una de varias cosas. */
function elegir<Clave extends Exclude<keyof Eleccion, 'libera'>>(
  id: Clave,
  rotulo: string,
  opciones: Readonly<Record<Eleccion[Clave], string>>,
  resto: Pick<Ajuste<Configuracion>, 'ayuda' | 'disponible'> = {},
): Ajuste<Configuracion> {
  const valores = Object.keys(opciones);
  const esSuyo = (valor: string): valor is Eleccion[Clave] => valores.includes(valor);
  return {
    disponible: ({ clase }) => clase === LIBRE,
    ...resto,
    clase: 'elegir',
    id,
    rotulo,
    opciones: Object.entries<string>(opciones).map(([valor, suyo]) => ({ valor, rotulo: suyo })),
    leer: (configuracion) => (configuracion.clase === LIBRE ? configuracion[id] : ''),
    poner: (configuracion, valor) =>
      configuracion.clase === LIBRE && esSuyo(valor) ? { ...configuracion, [id]: valor } : configuracion,
  };
}

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'zona',
    rotulo: 'De dónde salen los bloques',
    disponible: ({ clase }) => clase === 'parentesis',
    opciones: [
      { valor: 'pila', rotulo: 'De la pila' },
      { valor: 'dinamica', rotulo: 'De `malloc`' },
    ],
    leer: (configuracion) => (configuracion.clase === 'parentesis' ? configuracion.zona : ''),
    poner: (configuracion, zona) =>
      configuracion.clase === 'parentesis' && (zona === 'pila' || zona === 'dinamica')
        ? { ...configuracion, zona }
        : configuracion,
  },
  elegir('lenguaje', 'Lenguaje', { c: 'C', cpp: 'C++' }),
  elegir('lugar', 'Dónde se declara `x`', { dentro: 'Dentro de `pedir`', fuera: 'Fuera, en el archivo' }),
  elegir('como', 'Cómo se declara', {
    corriente: '`int x`',
    static: '`static int x`',
    thread_local: '`thread_local int x`',
    dinamica: 'Un puntero a memoria dinámica',
  }),
  elegir(
    'empieza',
    'Con qué empieza',
    { 'con-un-numero': 'Con un 1', 'consigo-misma': 'Consigo misma: `int x = x;`' },
    { disponible: (configuracion) => configuracion.clase === LIBRE && configuracion.como !== 'dinamica' },
  ),
  elegir('devuelve', 'Qué devuelve `pedir`', { valor: 'El valor', direccion: 'La dirección' }),
  {
    clase: 'activar',
    id: 'libera',
    rotulo: 'Alguien la libera',
    ayuda: 'Lo hace `pedir` si devuelve el valor, y `main` si recibe la dirección.',
    disponible: ({ clase }) => clase === LIBRE,
    leer: (configuracion) => configuracion.clase === LIBRE && configuracion.libera,
    poner: (configuracion, libera) =>
      configuracion.clase === LIBRE ? { ...configuracion, libera } : configuracion,
  },
];
