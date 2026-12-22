import type { Final, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Operacion, Suceso } from './motor.ts';
import { motor } from './motor.ts';

/** `a=100 -a` es pedir cien bytes para `a` y liberarlos. */
export function programa(escrito: string): readonly Operacion[] {
  return escrito.split(' ').map((orden): Operacion => {
    const [nombre = '', bytes] = orden.split('=');
    return bytes === undefined
      ? { tipo: 'liberar', nombre: orden.slice(1) }
      : { tipo: 'pedir', nombre, bytes: Number(bytes) };
  });
}

const huecos = ({ bloques }: Estado): number => bloques.filter(({ de }) => de === null).length;
const libres = ({ bloques }: Estado): number =>
  bloques.reduce((total, { mide, de }) => total + (de === null ? mide : 0), 0);
const faltaSitio = ({ estado }: Final<Estado>): boolean => estado.sinSitio.length > 0;

const NINGUNA = 0;
const SOLO_LA_PRIMERA = 1;
const SOLO_LA_SEGUNDA = 2;
const LAS_DOS = 3;

/** Qué historias se han quedado sin sitio, como opción de `QUIEN_SE_QUEDA_SIN_SITIO`. */
const quienes = ([una, otra]: readonly [Final<Estado>, Final<Estado>]): number =>
  faltaSitio(una)
    ? faltaSitio(otra)
      ? LAS_DOS
      : SOLO_LA_PRIMERA
    : faltaSitio(otra)
      ? SOLO_LA_SEGUNDA
      : NINGUNA;

const QUIEN_SE_QUEDA_SIN_SITIO = [
  'Ninguna',
  'La del primer ajuste',
  'La del mejor ajuste',
  'Las dos',
] as const;

/** Dos huecos, de 240 y de 176 bytes, separados por un bloque vivo. No queda nada libre al final. */
const DOS_HUECOS = 'a=230 b=24 c=160 d=24 -a -c';

const CON_DOS_HUECOS = { funde: true, terreno: 496 } as const;

export const mesaDelAsignador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-asignador-de-lista-libre',
    titulo: 'Un asignador que se deja mirar',
    resumen:
      'Un terreno pequeño, sus bloques y su lista de huecos, con cada vecino que se mira y cada etiqueta que se escribe.',
    representa: [
      'El asignador de `ejemplos/asignador-por-dentro`, con sus mismas direcciones, etiquetas y enlaces.',
      'Cinco maneras de elegir hueco, y cuántos huecos mira cada una.',
      'La fragmentación interna y la externa, contadas byte a byte.',
    ],
    omite: [
      'Lo que tarda cada paso. Aquí se cuentan huecos mirados, y en una máquina cada uno puede ser un fallo de caché.',
      'Que el programa escriba donde no debe. En C, un byte de más en un bloque estropea la etiqueta del siguiente.',
      'Los hilos. Dos hilos no podrían usar este asignador a la vez sin un cerrojo.',
    ],
    fuentes: [
      { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: '§17.2 y §17.3' },
      { recurso: '04-paper-1995-wilson-alloc-1995', lugar: 'págs. 28 a 30' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'partir-y-fundir',
      titulo: 'Tres bloques, uno más y ninguno',
      invitacion:
        'El programa pide tres veces 100 bytes, libera el de en medio, pide 40 y después lo libera todo. Párate en cada `liberar` y mira a qué vecino pregunta.',
      configuracion: {
        politica: 'primero',
        funde: true,
        terreno: 512,
        programa: programa('a=100 b=100 c=100 -b d=40 -a -d -c'),
      },
      horizonte: 40,
      fotogramas: [0, 9, 13, 16, 28],
      prediccion: {
        pregunta: '¿Cuántos huecos quedan cuando ya no hay ningún bloque vivo?',
        opciones: ['Uno', 'Cuatro', 'Cinco'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => [1, 4, 5].indexOf(huecos(estado)),
        explicacion: ([{ estado }]) =>
          `Al acabar, la lista tiene ${huecos(estado) === 1 ? 'un solo hueco' : `${huecos(estado)} huecos`}, de ${libres(estado)} bytes. Cada \`liberar\` pregunta a sus dos vecinos y se junta con los que estén libres, así que el terreno vuelve a quedar como al principio.`,
      },
    },
    {
      id: 'sin-juntar',
      titulo: 'Todo libre y no cabe',
      invitacion:
        'Las dos historias piden y liberan lo mismo. En la segunda, nadie junta los huecos vecinos. Mira qué contesta cada una cuando al final se piden 200 bytes.',
      configuracion: {
        politica: 'primero',
        funde: true,
        terreno: 352,
        programa: programa('a=100 b=100 c=100 -a -b -c d=200'),
      },
      horizonte: 40,
      fotogramas: [0, 9, 21, 24],
      comparar: {
        rotulos: ['Juntando vecinos', 'Sin juntarlos'],
        configuracion: {
          politica: 'primero',
          funde: false,
          terreno: 352,
          programa: programa('a=100 b=100 c=100 -a -b -c d=200'),
        },
      },
      prediccion: {
        pregunta: '¿Encuentra sitio para los 200 bytes la que no junta los huecos?',
        opciones: ['Sí', 'No'],
        segun: 'las-dos-historias',
        correcta: ([, sinJuntar]) => (faltaSitio(sinJuntar) ? 1 : 0),
        explicacion: ([juntando, sinJuntar]) =>
          `Sin juntar quedan ${huecos(sinJuntar.estado)} huecos y ${libres(sinJuntar.estado)} bytes libres, pero ninguno de los huecos llega a 208. La que junta tenía un solo hueco, lo ha partido y le sobran ${libres(juntando.estado)} bytes.`,
      },
    },
    {
      id: 'donde-gana-el-mejor',
      titulo: 'Dos huecos y dos peticiones',
      invitacion:
        'Hay un hueco de 240 y otro de 176. Se piden 150 bytes y después 230. Mira en qué hueco pone cada una la primera petición.',
      configuracion: {
        ...CON_DOS_HUECOS,
        politica: 'primero-por-direccion',
        programa: programa(`${DOS_HUECOS} e=150 f=230`),
      },
      horizonte: 60,
      fotogramas: [0, 20, 27],
      comparar: {
        rotulos: ['Primer ajuste', 'Mejor ajuste'],
        configuracion: {
          ...CON_DOS_HUECOS,
          politica: 'mejor',
          programa: programa(`${DOS_HUECOS} e=150 f=230`),
        },
      },
      prediccion: {
        pregunta: '¿Cuál de las dos se queda sin sitio para alguna petición?',
        opciones: QUIEN_SE_QUEDA_SIN_SITIO,
        segun: 'las-dos-historias',
        correcta: quienes,
        explicacion: ([primero, mejor]) =>
          `El primer ajuste gasta el hueco grande en la petición pequeña, y luego los ${libres(primero.estado)} bytes que quedan están en dos trozos. El mejor ajuste guarda el grande para quien lo necesita y acaba con ${libres(mejor.estado)} bytes libres.`,
      },
    },
    {
      id: 'donde-pierde-el-mejor',
      titulo: 'Los mismos huecos y otras peticiones',
      invitacion:
        'Los huecos son los mismos, de 240 y de 176. Ahora se piden 100 bytes, luego 150 y luego otros 100. Fíjate en lo que sobra cada vez que se parte un hueco.',
      configuracion: {
        ...CON_DOS_HUECOS,
        politica: 'primero-por-direccion',
        programa: programa(`${DOS_HUECOS} e=100 f=150 g=100`),
      },
      horizonte: 60,
      fotogramas: [0, 20, 30],
      comparar: {
        rotulos: ['Primer ajuste', 'Mejor ajuste'],
        configuracion: {
          ...CON_DOS_HUECOS,
          politica: 'mejor',
          programa: programa(`${DOS_HUECOS} e=100 f=150 g=100`),
        },
      },
      prediccion: {
        pregunta: '¿Cuál se queda ahora sin sitio?',
        opciones: QUIEN_SE_QUEDA_SIN_SITIO,
        segun: 'las-dos-historias',
        correcta: quienes,
        explicacion: ([primero, mejor]) =>
          `Cada vez que elige el hueco más justo, el mejor ajuste deja un resto pequeño. Acaba con ${libres(mejor.estado)} bytes libres en ${huecos(mejor.estado)} trozos, y en ninguno caben 112. Al primer ajuste le quedan ${libres(primero.estado)}, pero ha atendido a todos.`,
      },
    },
    {
      id: 'sigue-donde-iba',
      titulo: 'Seguir buscando donde se quedó',
      invitacion:
        'Este asignador recuerda por dónde iba. Pide tú varias veces 24 bytes, libera alguno y mira cuándo vuelve a los huecos del principio.',
      configuracion: {
        politica: 'siguiente',
        funde: true,
        terreno: 512,
        programa: programa('a=50 b=50 c=50 d=50 -a -c e=24 f=24'),
      },
      horizonte: 60,
      fotogramas: [0, 12, 26],
    },
  ],
};

export default registrar(mesaDelAsignador);
