import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import type { Accion, Configuracion, Estado, Operacion, Suceso } from './motor.ts';
import { motor } from './motor.ts';

/** `a=100 -a trim` es pedir cien bytes para `a`, liberarlos y llamar a `malloc_trim(0)`. */
export function programa(escrito: string): readonly Operacion[] {
  return escrito.split(' ').map((orden): Operacion => {
    if (orden === 'trim') return { tipo: 'recortar' };
    const [nombre = '', bytes] = orden.split('=');
    return bytes === undefined
      ? { tipo: 'liberar', nombre: orden.slice(1) }
      : { tipo: 'pedir', nombre, bytes: Number(bytes) };
  });
}

/** Lo que ocupa el montón en memoria, en KiB. */
const ocupa = ({ presentes }: Estado): number =>
  presentes.reduce((total, { desde, hasta }) => total + (hasta - desde) * 4, 0);

const QUE_TAPA = { vivo: 0, hueco: 0, tablas: 1, guardado: 2 } as const;

/** Qué trozo va justo antes de la cima, como opción de la primera escena. */
function queTapa({ trozos }: Estado): number {
  const ultimo = trozos.at(-1);
  return ultimo === undefined ? 3 : QUE_TAPA[ultimo.uso.tipo];
}

/** Cuántas páginas toca el primer hueco del montón, y cuántas de ellas siguen teniendo memoria. */
function paginasDelHueco({ trozos, presentes }: Estado): { readonly toca: number; readonly quedan: number } {
  const hueco = trozos.find(({ uso }) => uso.tipo === 'hueco');
  if (hueco === undefined) return { toca: 0, quedan: 0 };
  const primera = Math.floor(hueco.en / 4096);
  const ultima = Math.ceil((hueco.en + hueco.mide) / 4096);
  const quedan = presentes.reduce(
    (total, { desde, hasta }) => total + Math.max(0, Math.min(hasta, ultima) - Math.max(desde, primera)),
    0,
  );
  return { toca: ultima - primera, quedan };
}

const CUATRO = 'a=60000 b=60000 c=60000 d=60000';

export const mesaDeLaCima: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-quien-fija-la-cima',
    titulo: 'Quién sujeta la cima del montón',
    resumen:
      'El montón de glibc por dentro. Se ve cuándo baja su final, qué lo impide y qué memoria sigue ocupada.',
    representa: [
      'El montón de un programa de un solo hilo con glibc 2.43 en x86-64, con sus direcciones y sus tamaños exactos.',
      'La caché del hilo, el trozo superior, los dos umbrales y cómo se mueven solos.',
      'Qué páginas tienen memoria detrás después de cada operación.',
    ],
    omite: [
      'Los otros montones. Con varios hilos, glibc reparte las peticiones entre varias arenas, y las demás no crecen con `brk`.',
      'En qué contenedor está apuntado cada hueco. Se da el más pequeño de los que llegan. Lo que sobró de la última partición es una excepción, porque glibc lo prueba antes con las peticiones pequeñas.',
      'La memoria del resto del proceso, como el código, la pila y las bibliotecas.',
    ],
    fuentes: [
      { recurso: '04-especificacion-2025-man3-mallopt', lugar: '«M_MMAP_THRESHOLD» y «M_TRIM_THRESHOLD»' },
      { recurso: '04-especificacion-2025-man3-malloc_trim', lugar: '«DESCRIPTION» y «NOTES»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-linea-de-mas',
      titulo: 'La línea que lo cambia todo',
      invitacion:
        'Las dos historias piden un bloque de 24 bytes y cuatro de 60 000, y después lo liberan todo en el mismo orden. La segunda empieza con `free(malloc(1))`. Busca quién se queda arriba en la primera.',
      configuracion: { programa: programa(`p=24 ${CUATRO} -p -a -b -c -d`) },
      horizonte: 30,
      fotogramas: [0, 7, 9, 16],
      comparar: {
        rotulos: ['Sin la línea', 'Con la línea'],
        configuracion: { programa: programa(`z=1 -z p=24 ${CUATRO} -p -a -b -c -d`) },
      },
      prediccion: {
        pregunta:
          '¿Qué hay pegado al trozo superior cuando acaba la historia sin la línea y ya no queda ningún bloque vivo?',
        opciones: [
          'El bloque `d`, que se ha liberado el último',
          'Un trozo que no ha pedido el programa',
          'El bloque `p`, guardado en la caché',
          'Nada, porque el montón se ha quedado vacío',
        ],
        segun: 'las-dos-historias',
        correcta: ([sin]) => queTapa(sin.estado),
        explicacion: ([sin, con]) =>
          `Sin la línea, el montón acaba en ${numeroEscrito(sin.estado.fin)} bytes, y con ella, en ${numeroEscrito(con.estado.fin)}. Las tablas de la caché se crean con el primer \`free\` de un bloque pequeño. Si llega cuando el montón ya está lleno, quedan encima de todo. Si llega al principio, quedan en el fondo y no estorban.`,
      },
    },
    {
      id: 'de-arriba-abajo',
      titulo: 'Dos órdenes para liberar lo mismo',
      invitacion:
        'Una historia libera los bloques desde el de abajo y la otra, desde el de arriba. Mira en cuántas veces baja el final del montón.',
      configuracion: { programa: programa(`z=1 -z ${CUATRO} -a -b -c -d`) },
      horizonte: 30,
      fotogramas: [0, 9, 15],
      comparar: {
        rotulos: ['Desde abajo', 'Desde arriba'],
        configuracion: { programa: programa(`z=1 -z ${CUATRO} -d -c -b -a`) },
      },
      prediccion: {
        pregunta: '¿Cuál acaba con el montón más pequeño?',
        opciones: ['La que libera desde abajo', 'La que libera desde arriba', 'Acaban igual'],
        segun: 'las-dos-historias',
        correcta: ([abajo, arriba]) =>
          abajo.estado.fin === arriba.estado.fin ? 2 : abajo.estado.fin < arriba.estado.fin ? 0 : 1,
        explicacion: ([abajo, arriba]) =>
          `Las dos acaban en ${numeroEscrito(abajo.estado.fin)} bytes. Desde abajo hacen falta ${abajo.estado.llamadas} llamadas al sistema en total, y desde arriba, ${arriba.estado.llamadas}, porque el trozo superior va creciendo y pasa varias veces del umbral.`,
      },
    },
    {
      id: 'uno-vivo-arriba',
      titulo: 'Un bloque de mil bytes encima de todo',
      invitacion:
        'Se liberan los cuatro bloques grandes, pero queda vivo `e`, que está encima. Al final alguien llama a `malloc_trim(0)`. Mira por separado lo que mide el montón y lo que ocupa.',
      configuracion: { programa: programa(`z=1 -z ${CUATRO} e=1000 -a -b -c -d trim`) },
      horizonte: 30,
      fotogramas: [0, 10, 17, 19],
      prediccion: {
        pregunta: '¿Queda memoria detrás de donde estaban los cuatro bloques después de `malloc_trim`?',
        opciones: [
          'No, se ha ido toda',
          'Sí, la de las páginas que comparten con otros bloques',
          'Sí, toda, hasta que se libere `e`',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const { toca, quedan } = paginasDelHueco(estado);
          return quedan === 0 ? 0 : quedan < toca ? 1 : 2;
        },
        explicacion: ([{ estado }]) => {
          const { toca, quedan } = paginasDelHueco(estado);
          return `Los cuatro bloques tocaban ${toca} páginas y quedan ${quedan}, la primera y la última, que también tienen dentro otros trozos. El montón sigue midiendo ${numeroEscrito(estado.fin)} bytes y ocupa ${ocupa(estado)} KiB, porque \`madvise\` suelta páginas de un hueco esté donde esté.`;
        },
      },
    },
    {
      id: 'dos-veces-lo-mismo',
      titulo: 'Doscientos mil bytes, dos veces',
      invitacion:
        'El programa pide 200 000 bytes y los libera. Luego hace exactamente lo mismo. Fíjate en los umbrales después del primer `free`.',
      configuracion: { programa: programa('a=200000 -a b=200000 -b') },
      horizonte: 12,
      fotogramas: [0, 2, 3, 7],
      prediccion: {
        pregunta: '¿Qué pasa con la memoria la segunda vez que se libera?',
        opciones: ['Vuelve entera al sistema', 'Se queda en el montón'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (ocupa(estado) === 0 ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Quedan ${ocupa(estado)} KiB en el montón. Al liberar un bloque de \`mmap\`, glibc supone que el programa va a pedir más como ese y sube los umbrales. El segundo ya no llega al de \`mmap\`, y al liberarlo la cima se queda lejos de los ${numeroEscrito(estado.umbralDeRecorte)} bytes que ahora hacen falta para recortar.`,
      },
    },
  ],
};

export default registrar(mesaDeLaCima);
