/** Qué hay en cada sitio en un instante, y lo que nunca puede ocurrir. */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { Invariante, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { anchoDe, buferDe, buferesDe, bytesDe, gastadoEn, lotesDe, porQueNoCopiar } from './motor.ts';
import { ancho, nombreDelEnlace, tamano } from './textos.ts';
import type { Estado } from './tipos.ts';

const CONSEJOS = '17-2026-nvidia-cuda-best-practices-13-5';
const A100 = '17-2020-nvidia-ampere-a100-whitepaper';

const seguidos = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: Math.max(0, hasta - desde + 1) }, (_, lugar) => desde + lugar);

const idsDeLotes = (desde: number, hasta: number): readonly string[] =>
  seguidos(desde, hasta).map((lote) => `lote-${lote}`);

const cuantosLotes = (cuantos: number): string => (cuantos === 1 ? '1 lote' : `${cuantos} lotes`);

/** El primero que aún no ha salido. */
const porSalir = ({ copiando, copiados }: Estado): number => copiados + (copiando === null ? 1 : 2);

function memoria(estado: Estado): PiezaViva {
  const { configuracion } = estado;
  const partes = idsDeLotes(porSalir(estado), lotesDe(configuracion));
  return {
    id: 'memoria',
    padre: null,
    nombre: 'Memoria principal',
    ingles: 'host memory',
    valor: partes.length === 0 ? 'todo mandado' : `${cuantosLotes(partes.length)} por mandar`,
    explicacion: `Aquí están los ${tamano(configuracion.total)} que hay que llevar, en memoria fijada, repartidos en envíos de ${tamano(configuracion.lote)}.`,
    partes,
    relaciones: [
      { tipo: 'alimenta', hacia: 'cable', explicacion: 'De ella lee el motor de copia de la tarjeta.' },
    ],
    cita: { recurso: CONSEJOS, lugar: '§10.1.1, p. 32' },
  };
}

const parteDelTiempo = (cuanto: number, momento: number): string =>
  `${Math.round((100 * cuanto) / momento)} %`;

/** Qué parte del tiempo se le ha ido al cable en cada cosa, contando el envío que tenga a medias. */
function tiemposDelCable({ copiando, momento, ocupado }: Estado): readonly Cifra[] {
  if (momento === 0) return [];
  const aMedias = copiando === null ? { arranque: 0, viaje: 0 } : gastadoEn(copiando, momento);
  return [
    {
      nombre: 'Tiempo llevando datos',
      valor: parteDelTiempo(ocupado.viaje + aMedias.viaje, momento),
      categoria: 'implementacion',
    },
    {
      nombre: 'Tiempo poniendo envíos en marcha',
      valor: parteDelTiempo(ocupado.arranque + aMedias.arranque, momento),
      categoria: 'implementacion',
    },
  ];
}

function queHaceElCable({ copiando, momento }: Estado): string {
  if (copiando === null) return 'parado';
  return momento < copiando.viaja ? `se prepara el lote ${copiando.lote}` : `lleva el lote ${copiando.lote}`;
}

function cable(estado: Estado): PiezaViva {
  const { configuracion, copiando } = estado;
  const espera: RelacionViva = {
    tipo: 'espera',
    hacia: 'calculo',
    explicacion: 'No queda ningún búfer libre. Hasta que acabe con un lote, no puede llegar otro.',
  };
  return {
    id: 'cable',
    padre: null,
    nombre: nombreDelEnlace(configuracion.enlace),
    ingles: 'PCI Express link',
    valor: queHaceElCable(estado),
    explicacion:
      'El enlace que une el procesador con la tarjeta. Lleva un lote cada vez, y cada envío paga además lo que cuesta ponerlo en marcha.',
    termino: 'pcie',
    cifras: [
      {
        nombre: 'Lo que da en cada sentido',
        valor: ancho(anchoDe(configuracion.enlace)),
        categoria: 'implementacion',
        matiz: 'como mucho; las copias de un programa se quedan por debajo',
        cita: { recurso: A100, lugar: 'pp. 17 y 53' },
      },
      ...tiemposDelCable(estado),
    ],
    partes: copiando === null ? [] : [`lote-${copiando.lote}`],
    relaciones: [
      { tipo: 'alimenta', hacia: 'tarjeta', explicacion: 'Le lleva los lotes, uno detrás de otro.' },
      ...(porQueNoCopiar(estado) === 'sin-bufer' ? [espera] : []),
    ],
    cita: { recurso: A100, lugar: 'pp. 17 y 53' },
  };
}

function tarjeta({ configuracion, copiados, calculados }: Estado): PiezaViva {
  const lotes = lotesDe(configuracion);
  const calcula = configuracion.calculo !== null;
  return {
    id: 'tarjeta',
    padre: null,
    nombre: 'Tarjeta gráfica',
    ingles: 'GPU',
    valor: calcula
      ? `${calculados} de ${cuantosLotes(lotes)} ${lotes === 1 ? 'calculado' : 'calculados'}`
      : `${copiados} de ${cuantosLotes(lotes)} ${lotes === 1 ? 'recibido' : 'recibidos'}`,
    explicacion: calcula
      ? 'Tiene su propia memoria, y aquí solo calcula con lo que ya ha llegado a ella.'
      : 'Tiene su propia memoria. En esta escena solo recibe.',
    partes: calcula
      ? ['calculo', ...seguidos(1, buferesDe(configuracion)).map((bufer) => `bufer-${bufer}`), 'acabados']
      : idsDeLotes(1, copiados),
    relaciones: [],
    cita: { recurso: CONSEJOS, lugar: '§10.1, p. 31' },
  };
}

function calculo({ configuracion, calculando, momento, ocupado }: Estado, ritmo: number): PiezaViva {
  return {
    id: 'calculo',
    padre: 'tarjeta',
    nombre: 'Unidades de cálculo',
    ingles: 'streaming multiprocessors',
    valor: calculando === null ? 'parado' : `con el lote ${calculando.lote}`,
    explicacion:
      'Hacen el trabajo con un lote cada vez. Mientras no hay ninguno en la tarjeta, están paradas.',
    cifras: [
      {
        nombre: 'Lo que calcula',
        valor: ancho(ritmo),
        categoria: 'ilustracion',
        matiz: 'elegido para la escena; depende de lo que se haga con cada byte',
      },
      ...(momento === 0
        ? []
        : [
            {
              nombre: 'Tiempo que ha estado trabajando',
              valor: parteDelTiempo(
                ocupado.calculo + (calculando === null ? 0 : momento - calculando.empezo),
                momento,
              ),
              categoria: 'implementacion' as const,
            },
          ]),
    ],
    partes: [],
    relaciones:
      calculando === null
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: `bufer-${buferDe(configuracion, calculando.lote)}`,
              explicacion: 'Lee de ahí. Hasta que acabe, nadie puede escribir encima.',
            },
          ],
  };
}

function bufer({ configuracion, copiando, copiados, calculados }: Estado, numero: number): PiezaViva {
  const suyo = seguidos(calculados + 1, copiados).find((lote) => buferDe(configuracion, lote) === numero);
  const seLlena =
    copiando !== null && buferDe(configuracion, copiando.lote) === numero ? copiando.lote : null;
  return {
    id: `bufer-${numero}`,
    padre: 'tarjeta',
    nombre: buferesDe(configuracion) === 1 ? 'Búfer' : `Búfer ${numero}`,
    ingles: 'device buffer',
    valor:
      suyo !== undefined
        ? `guarda el lote ${suyo}`
        : seLlena === null
          ? 'libre'
          : `se llena con el lote ${seLlena}`,
    explicacion:
      'Sitio para un lote en la memoria de la tarjeta. No se puede llenar otra vez hasta que se acaba de calcular con lo que tiene.',
    partes: suyo === undefined ? [] : [`lote-${suyo}`],
    relaciones: [],
    cita: { recurso: CONSEJOS, lugar: '§10.1.2, pp. 32-33' },
  };
}

function acabados({ calculados }: Estado): PiezaViva {
  return {
    id: 'acabados',
    padre: 'tarjeta',
    nombre: 'Lotes acabados',
    valor: cuantosLotes(calculados),
    explicacion: 'Los lotes con los que ya se ha calculado. Su búfer vuelve a estar libre.',
    partes: idsDeLotes(1, calculados),
    relaciones: [],
  };
}

function dondeEsta(
  { configuracion, copiando, calculando, copiados, calculados, momento }: Estado,
  lote: number,
): Pick<PiezaViva, 'padre' | 'valor'> {
  if (lote === copiando?.lote)
    return { padre: 'cable', valor: momento < copiando.viaja ? 'a punto de salir' : 'en camino' };
  if (lote > copiados) return { padre: 'memoria', valor: 'espera en la memoria' };
  if (configuracion.calculo === null) return { padre: 'tarjeta', valor: 'en la tarjeta' };
  if (lote <= calculados) return { padre: 'acabados', valor: 'hecho' };
  return {
    padre: `bufer-${buferDe(configuracion, lote)}`,
    valor: lote === calculando?.lote ? 'se está calculando' : 'en la tarjeta',
  };
}

const unLote = (estado: Estado, lote: number): PiezaViva => ({
  id: `lote-${lote}`,
  ...dondeEsta(estado, lote),
  nombre: `Lote ${lote}`,
  explicacion: `Son ${tamano(bytesDe(estado.configuracion, lote))} que cruzan el cable en un solo envío.`,
  partes: [],
  relaciones: [],
});

export const piezas = (_estado: Estado): readonly string[] => ['memoria', 'cable', 'tarjeta'];

const numeroDe = (id: string, clase: string, hasta: number): number | null => {
  const cifras = new RegExp(`^${clase}-([1-9]\\d*)$`, 'u').exec(id)?.[1];
  const numero = Number(cifras);
  return cifras !== undefined && numero <= hasta ? numero : null;
};

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'memoria') return memoria(estado);
  if (id === 'cable') return cable(estado);
  if (id === 'tarjeta') return tarjeta(estado);
  const { configuracion } = estado;
  const lote = numeroDe(id, 'lote', lotesDe(configuracion));
  if (lote !== null) return unLote(estado, lote);
  if (configuracion.calculo === null) return null;
  if (id === 'calculo') return calculo(estado, configuracion.calculo);
  if (id === 'acabados') return acabados(estado);
  const suyo = numeroDe(id, 'bufer', buferesDe(configuracion));
  return suyo === null ? null : bufer(estado, suyo);
}

export const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'solo se calcula con lo que ha llegado',
    seCumple: ({ calculando, copiados, calculados }) => (calculando?.lote ?? calculados) <= copiados,
  },
  {
    nombre: 'cada lote que está en la tarjeta tiene su búfer',
    seCumple: ({ configuracion, copiando, copiados, calculados }) =>
      configuracion.calculo === null ||
      copiados - calculados + (copiando === null ? 0 : 1) <= buferesDe(configuracion),
  },
  {
    nombre: 'nada sigue en marcha después de acabar',
    seCumple: ({ momento, copiando, calculando }) =>
      [copiando, calculando].every((tarea) => tarea === null || tarea.acaba > momento),
  },
  {
    nombre: 'por turnos, el cable y la tarjeta no trabajan a la vez',
    seCumple: ({ copiando, calculando }) => copiando === null || calculando === null,
    exigible: ({ configuracion }) =>
      !configuracion.solapar || configuracion.calculo === null || lotesDe(configuracion) === 1,
  },
];
