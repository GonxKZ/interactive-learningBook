/** Las escenas de la mesa `techo`. Las respuestas y las cifras salen de los puntos que se han visto. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { caudal, decimal, operaciones, porcentaje } from '../comun/cifras.ts';
import type { AccionDeTecho, Cambio, ConfiguracionDeTecho, EstadoDeTecho } from './motor.ts';
import { PROGRAMA, aprovecha } from './programa.ts';
import type { Programa } from './programa.ts';
import { caudalDeMemoria, freno, gflopsDe, usoDe } from './punto.ts';
import type { Punto } from './punto.ts';
import { RECURSOS } from './tejados.ts';
import { EL_DEL } from './textos.ts';

type Escena = Escenario<ConfiguracionDeTecho, EstadoDeTecho, AccionDeTecho>;
type Acabada = Final<EstadoDeTecho>;

/** El último punto que cumple una condición. */
function visto({ estado }: Acabada, cual: (programa: Programa) => boolean): Punto {
  const punto = estado.rastro.findLast(({ programa }) => cual(programa));
  if (punto === undefined) throw new RangeError('Ese programa no ha corrido en esta historia');
  return punto;
}

/** Cuántas veces más deprisa va un programa que otro. */
const veces = (rapido: Punto, lento: Punto): number => gflopsDe(rapido) / gflopsDe(lento);

const enOperaciones = (punto: Punto): string => operaciones(gflopsDe(punto));

const deSuTecho = (punto: Punto): string => porcentaje(usoDe(punto, freno(punto)));

/** Las operaciones que haría un programa si llegara a su techo más bajo. */
const techoMasBajo = (punto: Punto): number => gflopsDe(punto) / usoDe(punto, freno(punto));

/** Lo que harían las unidades si no les faltara nada. */
const pico = (punto: Punto): number => {
  const suyo = punto.techos.find(({ recurso }) => recurso === 'unidades');
  return suyo === undefined ? 0 : suyo.ritmo * punto.gasto.flop;
};

const cambiando = <M extends keyof Programa>(
  mando: M,
  valores: readonly Programa[M][],
  hacer: (mando: M, a: Programa[M]) => Cambio,
): readonly Cambio[] => valores.map((a) => hacer(mando, a));

const cuantoDaDeSi: Escena = {
  id: 'cuanto-da-de-si',
  titulo: 'Cuánto da de sí',
  invitacion:
    'La GPU de esta máquina puede hacer unos veintidós billones de operaciones por segundo. Ponle cuatro programas, uno detrás de otro, y mira cuántas hace con cada uno.',
  configuracion: {
    programa: { ...PROGRAMA, nombre: 'copia', tesela: 128, orden: 'cuadro' },
    guion: [
      { mando: 'nombre', a: 'escalar' },
      { mando: 'nombre', a: 'matriz-vector' },
      { mando: 'nombre', a: 'matriz-matriz' },
    ],
  },
  horizonte: 12,
  fotogramas: [0, 3, 7],
  prediccion: {
    pregunta: '¿Qué parte de las operaciones que podría hacer la GPU hace el producto escalar?',
    opciones: ['Casi todas', 'Alrededor de la mitad', 'Menos de una de cada cien'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const punto = visto(final, ({ nombre }) => nombre === 'escalar');
      const parte = gflopsDe(punto) / pico(punto);
      if (parte > 0.75) return 0;
      return parte > 0.01 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const escalar = visto(final, ({ nombre }) => nombre === 'escalar');
      const matrices = visto(final, ({ nombre }) => nombre === 'matriz-matriz');
      return `Hace ${enOperaciones(escalar)} de los ${operaciones(pico(escalar))} que podrían hacer las unidades. Necesita 8 bytes para cada dos operaciones, y la memoria le da ${caudal(caudalDeMemoria(escalar))}: ya va al ${deSuTecho(escalar)} de su techo. En la misma GPU, multiplicar dos matrices hace ${enOperaciones(matrices)}, porque usa cada dato muchas veces.`;
    },
  },
};

const bajoLaVertiente: Escena = {
  id: 'bajo-la-vertiente',
  titulo: 'Bajo la vertiente',
  invitacion:
    'Un programa lee números de la memoria y hace una FMA con cada uno. Ve doblando las operaciones y mira cómo se mueve el punto.',
  configuracion: {
    programa: PROGRAMA,
    guion: cambiando('cuentas', [2, 4, 8, 16, 32, 64, 128, 256], (mando, a) => ({ mando, a })),
  },
  horizonte: 20,
  fotogramas: [0, 1, 7, 15],
  prediccion: {
    pregunta: '¿Cuánto más tarda el programa si hace el doble de operaciones con cada número?',
    opciones: ['El doble', 'La mitad más', 'Lo mismo'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [una, dos] = [1, 2].map((cuentas) => visto(final, (cual) => cual.cuentas === cuentas));
      const tarda = una === undefined || dos === undefined ? 0 : una.ritmo / dos.ritmo;
      if (tarda > 1.75) return 0;
      return tarda > 1.25 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (cuentas: number): Punto => visto(final, (cual) => cual.cuentas === cuentas);
      return `Tarda lo mismo. Con una FMA por número hace ${enOperaciones(de(1))} y con dos, ${enOperaciones(de(2))}: el doble de trabajo en el mismo tiempo. Lo que tarda es traer los números, y las unidades estaban paradas esperándolos. El regalo se acaba al pasar la esquina del tejado: de 128 a 256 FMA solo va ${decimal(veces(de(256), de(128)), 1)} veces más deprisa, porque ahora lo que no da más son las unidades.`;
    },
  },
};

const bajoLoLlano: Escena = {
  id: 'bajo-lo-llano',
  titulo: 'Bajo lo llano',
  invitacion:
    'Este programa hace 256 FMA con cada número. Acerca los datos a las unidades, primero a la L2 y luego a la L1, y después cambia las instrucciones.',
  configuracion: {
    programa: { ...PROGRAMA, cuentas: 256 },
    guion: [
      { mando: 'sitio', a: 'l2' },
      { mando: 'sitio', a: 'l1' },
      { mando: 'operacion', a: 'suma' },
      { mando: 'operacion', a: 'fma' },
      { mando: 'precision', a: 'double' },
    ],
  },
  horizonte: 14,
  fotogramas: [0, 1, 5, 11],
  prediccion: {
    pregunta: '¿Cuánto gana el programa cuando sus datos pasan de la memoria a la L1?',
    opciones: ['Unas cuarenta y cinco veces, lo que gana el caudal', 'El doble', 'Casi nada'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const enFma = (sitio: Programa['sitio']): Punto =>
        visto(
          final,
          (cual) => cual.sitio === sitio && cual.operacion === 'fma' && cual.precision === 'float',
        );
      const gana = veces(enFma('l1'), enFma('memoria'));
      if (gana > 10) return 0;
      return gana > 1.5 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (
        sitio: Programa['sitio'],
        operacion: Programa['operacion'],
        precision: Programa['precision'],
      ) =>
        visto(
          final,
          (cual) => cual.sitio === sitio && cual.operacion === operacion && cual.precision === precision,
        );
      const [lejos, cerca] = [de('memoria', 'fma', 'float'), de('l1', 'fma', 'float')];
      return `Va ${decimal(veces(cerca, lejos), 2)} veces más deprisa. Con 256 FMA por número, la memoria solo trabaja el ${porcentaje(usoDe(lejos, 'memoria'))} del tiempo, y darle más caudal no sirve de nada. Lo que mueve el punto es la instrucción: solo con sumas hace ${enOperaciones(de('l1', 'suma', 'float'))}, y con números \`double\`, ${enOperaciones(de('l1', 'fma', 'double'))}.`;
    },
  },
};

const subirPorLosBytes: Escena = {
  id: 'subir-por-los-bytes',
  titulo: 'Subir por los bytes',
  invitacion:
    'Dos matrices de 8192 × 8192 se multiplican por teselas. Dobla el lado de la tesela tres veces. Las operaciones son siempre las mismas.',
  configuracion: {
    programa: { ...PROGRAMA, nombre: 'matriz-matriz' },
    guion: cambiando('tesela', [32, 64, 128], (mando, a) => ({ mando, a })),
  },
  horizonte: 10,
  fotogramas: [0, 1, 4, 7],
  prediccion: {
    pregunta: '¿Cuánto más deprisa va con teselas de 128 que con teselas de 16?',
    opciones: ['Igual: hay que hacer las mismas operaciones', 'El doble', 'Más de ocho veces'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const gana = veces(
        visto(final, ({ tesela }) => tesela === 128),
        visto(final, ({ tesela }) => tesela === 16),
      );
      if (gana < 1.5) return 0;
      return gana < 4 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const [grande, pequena] = [128, 16].map((lado) => visto(final, ({ tesela }) => tesela === lado));
      if (grande === undefined || pequena === undefined) return '';
      return `Va ${decimal(veces(grande, pequena), 1)} veces más deprisa, de ${enOperaciones(pequena)} a ${enOperaciones(grande)}. Una tesela con el doble de lado tiene cuatro veces más resultados y necesita el doble de datos, así que cada byte sirve para el doble de operaciones. Al doblar tres veces el lado, el techo sube ocho veces por los bytes, y llega a ${decimal(techoMasBajo(grande) / techoMasBajo(pequena), 0)} porque algunas de las de 128 comparten sus datos en la L2. Además, las de 16 se quedan al ${deSuTecho(pequena)} del suyo, y las de 128 van al ${deSuTecho(grande)}.`;
    },
  },
};

const otroTecho: Escena = {
  id: 'debajo-hay-otro-techo',
  titulo: 'Debajo hay otro techo',
  invitacion:
    'Teselas de 32 × 32. Cambia cuáles se calculan a la vez, para que varios SM aprovechen los mismos datos desde la L2, y mira qué techo queda más bajo.',
  configuracion: {
    programa: { ...PROGRAMA, nombre: 'matriz-matriz', tesela: 32 },
    guion: [
      { mando: 'orden', a: 'filas' },
      { mando: 'orden', a: 'cuadro' },
      { mando: 'tesela', a: 64 },
    ],
  },
  horizonte: 10,
  fotogramas: [0, 1, 5, 7],
  prediccion: {
    pregunta: '¿Contra qué techo choca cuando los SM calculan cuadros de 6 × 6 teselas de 32?',
    opciones: ['El de la memoria', 'El de la L2', 'El de la L1', 'El de las unidades'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const punto = visto(final, ({ tesela, orden }) => tesela === 32 && orden === 'cuadro');
      return RECURSOS.indexOf(freno(punto));
    },
    explicacion: ([final]) => {
      const de = (tesela: number, orden: Programa['orden']): Punto =>
        visto(final, (cual) => cual.tesela === tesela && cual.orden === orden);
      const cuadro = de(32, 'cuadro');
      return `Contra ${EL_DEL[freno(cuadro)]}, y va al ${deSuTecho(cuadro)} de él. Al aprovechar cada dato unas ${decimal(aprovecha(32, 'cuadro'), 0)} veces en la L2, la memoria dejó de estorbar y el programa pasó de ${enOperaciones(de(32, 'disperso'))} a ${enOperaciones(cuadro)}. Ahora lo frena leer los datos de la memoria compartida: cada hilo lee cuatro números para hacer cuatro FMA. Con teselas de 64 lee ocho para hacer dieciséis, y sube a ${enOperaciones(de(64, 'cuadro'))}.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Monta el programa que quieras, ejecútalo y busca qué techo lo frena. Cada punto que sale está medido en la GPU de la máquina del libro.',
  configuracion: { programa: { ...PROGRAMA, cuentas: 8 }, guion: [] },
  horizonte: 40,
  fotogramas: [0, 1],
};

export const ESCENAS = [
  cuantoDaDeSi,
  bajoLaVertiente,
  bajoLoLlano,
  subirPorLosBytes,
  otroTecho,
  libre,
] as const;
