/** Lo que se puede señalar: el decisor, el programa con sus líneas, y los tres resultados. */
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import {
  comoDecide,
  dondeSeQueda,
  enPalabras,
  lineasDe,
  nombreDeDecisor,
  nombreDePrograma,
  tantosPasos,
} from './texto.ts';

const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...pieza });

const preguntaPorSiMisma = ({ decisor, programa }: Estado): boolean =>
  programa.tipo === 'contraria' && mismoDato(programa.de, decisor);

function examinarPrograma(estado: Estado): PiezaViva {
  const { programa } = estado;
  return suelta({
    id: 'programa',
    nombre: 'El programa',
    valor: `\`${nombreDePrograma(programa)}\``,
    explicacion:
      programa.tipo !== 'contraria'
        ? 'No le pregunta nada al decisor. Hace lo suyo, lo miren o no.'
        : preguntaPorSiMisma(estado)
          ? 'Le pregunta a este mismo decisor qué hará ella, y hace lo contrario.'
          : `Es la contraria de otro decisor, el que ${nombreDeDecisor(programa.de)}. A este no le pregunta nada.`,
    partes: lineasDe(programa).map((_, lugar) => `programa/linea-${lugar + 1}`),
    relaciones: preguntaPorSiMisma(estado)
      ? [
          {
            tipo: 'necesita',
            hacia: 'decisor',
            explicacion:
              'Lo llama en su segunda línea, y según lo que conteste sigue por un lado o por otro.',
          },
        ]
      : [],
  });
}

function examinarLinea({ programa, juicio, vistos }: Estado, numero: number): PiezaViva | null {
  const linea = lineasDe(programa)[numero - 1];
  if (linea === undefined) return null;
  const ultima = dondeSeQueda(programa, juicio.deVerdad);
  const sePara = juicio.deVerdad.tipo === 'se-para';
  // Si se para, la contraria se ha saltado el bucle. En los demás programas se pasa por todas las líneas.
  const saltada = sePara ? programa.tipo === 'contraria' && numero === 3 : numero > ultima;
  const huella =
    vistos < 2
      ? ''
      : saltada
        ? ' Esta vez no ha pasado por aquí.'
        : !sePara && numero === ultima
          ? ' Aquí es donde se ha quedado.'
          : '';
  return suelta({
    id: `programa/linea-${numero}`,
    padre: 'programa',
    nombre: `Línea ${numero}`,
    valor: `\`${linea.codigo}\``,
    explicacion: `${linea.queHace}${huella}`,
  });
}

function examinarRespuesta({ juicio: { respuesta }, vistos }: Estado): PiezaViva {
  const vista = vistos >= 1;
  return suelta({
    id: 'respuesta',
    nombre: 'Lo que contesta el decisor',
    valor: !vista ? 'todavía nada' : respuesta === null ? 'nada' : enPalabras(respuesta.respuesta),
    explicacion: !vista
      ? 'No se le ha preguntado todavía.'
      : respuesta === null
        ? 'Sigue ejecutando la copia del programa, y no sabe si parará de hacerlo.'
        : `Lo ha dicho después de ${tantosPasos(respuesta.pasos)}.`,
    relaciones: [{ tipo: 'necesita', hacia: 'decisor', explicacion: 'La da el decisor.' }],
  });
}

function examinarEjecucion({ juicio: { deVerdad }, vistos }: Estado): PiezaViva {
  const vista = vistos >= 2;
  const valor = deVerdad.tipo === 'se-para' ? `se para en ${tantosPasos(deVerdad.pasos)}` : 'no se para';
  return suelta({
    id: 'ejecucion',
    nombre: 'Lo que hace de verdad',
    valor: vista ? valor : 'sin ejecutar',
    explicacion: !vista
      ? 'Se ejecuta el programa y se cuentan sus pasos. Si pregunta al decisor, los de la respuesta también.'
      : deVerdad.tipo === 'se-para'
        ? 'Ha llegado a la última línea.'
        : deVerdad.repite
          ? 'Ha vuelto a un estado por el que ya había pasado, así que hará siempre lo mismo.'
          : 'No se ha parado ni ha repetido ningún estado en todo el rato que se le ha mirado. Que no se parará se sabe leyendo su texto.',
    relaciones: [{ tipo: 'necesita', hacia: 'programa', explicacion: 'Es lo que pasa al ejecutarlo.' }],
  });
}

function porQue(estado: Estado): string {
  const { decisor, juicio } = estado;
  const { respuesta, veredicto } = juicio;
  if (respuesta === null) {
    return 'Un decisor tiene que contestar siempre. Este se queda esperando algo que no llega.';
  }
  if (preguntaPorSiMisma(estado)) {
    const [dijo, haria] =
      respuesta.respuesta === 'se-para'
        ? ['que no se para', 'se habría parado']
        : ['que se para', 'no se habría parado'];
    return `El programa hace justo lo contrario de lo que conteste el decisor. Si hubiera dicho ${dijo}, ${haria}.`;
  }
  if (veredicto === 'acierta') return 'Con este programa, sí. Tendría que acertar con todos.';
  return decisor.tipo === 'limite' && respuesta.respuesta === 'no-se-para'
    ? 'Se cansó de esperar antes de tiempo. El programa solo tardaba.'
    : 'Contesta sin mirar el programa, y con alguno tenía que fallar.';
}

function examinarVeredicto(estado: Estado): PiezaViva {
  const vista = estado.vistos >= 3;
  const { veredicto } = estado.juicio;
  return suelta({
    id: 'veredicto',
    nombre: 'La comparación',
    valor: !vista ? 'sin comparar' : veredicto === 'no-contesta' ? 'no contesta' : veredicto,
    explicacion: vista
      ? porQue(estado)
      : 'Se compara lo que ha dicho el decisor con lo que ha hecho el programa.',
    relaciones: [
      { tipo: 'necesita', hacia: 'respuesta', explicacion: 'Lo que ha dicho.' },
      { tipo: 'necesita', hacia: 'ejecucion', explicacion: 'Lo que ha pasado.' },
    ],
  });
}

/** Cómo está una pieza, o `null` si no existe. */
export function examinar(estado: Estado, id: string): PiezaViva | null {
  const linea = /^programa\/linea-([1-9])$/u.exec(id)?.[1];
  if (linea !== undefined) return examinarLinea(estado, Number(linea));
  switch (id) {
    case 'decisor':
      return suelta({
        id,
        nombre: 'El decisor',
        valor: nombreDeDecisor(estado.decisor),
        explicacion: comoDecide(estado.decisor),
      });
    case 'programa':
      return examinarPrograma(estado);
    case 'respuesta':
      return examinarRespuesta(estado);
    case 'ejecucion':
      return examinarEjecucion(estado);
    case 'veredicto':
      return examinarVeredicto(estado);
    default:
      return null;
  }
}
