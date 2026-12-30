/** Lo que contesta cada cosa que se puede señalar en la mesa del fotograma. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { cifra, contar } from '../comun/texto.ts';
import type { Barrera, Plan } from './compilar.ts';
import { barrerasPuestas, planDe } from './estado.ts';
import type { Estado } from './estado.ts';
import { FICHA, paginasDe, PASES, RECURSOS } from './grafo.ts';
import type { IdPase, IdRecurso } from './grafo.ts';
import {
  aQueEspera,
  EL_PASE,
  EL_RECURSO,
  enMiB,
  enMs,
  narrarAveria,
  NOMBRE_DE_PASE,
  NOMBRE_DE_REPARTO,
  recursos,
} from './palabras.ts';
import { finDe } from './tarjeta.ts';

type RelacionViva = PiezaViva['relaciones'][number];

const enNumero = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'ilustracion',
  ...(matiz === undefined ? {} : { matiz }),
});
const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Los pases que ya se han declarado: todos, si se ha pasado de esa fase. */
const declarados = ({ fase, hechos }: Estado, { declarados: todos }: Plan) =>
  fase === 'declarar' ? todos.slice(0, hechos) : todos;

const yaCompilado = ({ fase }: Estado): boolean => fase === 'ejecutar' || fase === 'acabado';

/** Los que ya se sabe que sobran. */
function quitados({ fase, hechos }: Estado, { descartes }: Plan): readonly IdPase[] {
  if (fase === 'declarar') return [];
  return (fase === 'descartar' ? descartes.slice(0, hechos) : descartes).map(({ pase }) => pase);
}

function grafo(estado: Estado, plan: Plan): PiezaViva {
  const hay = declarados(estado, plan);
  const fuera = quitados(estado, plan);
  return {
    id: 'grafo',
    padre: null,
    nombre: 'El grafo del fotograma',
    valor: `${contar(hay.length, 'pase', 'pases')}${fuera.length === 0 ? '' : `, ${cifra(fuera.length)} de más`}`,
    explicacion:
      'Cada pase dice qué lee y qué escribe antes de que se dibuje nada. Con eso se sabe de quién depende cada uno. Se rehace entero en cada fotograma.',
    categoria: 'implementacion',
    partes: hay.map(({ id }) => `pase/${id}`),
    relaciones: [
      { tipo: 'controla', hacia: 'tarjeta', explicacion: 'Decide qué se le manda y en qué orden.' },
      {
        tipo: 'controla',
        hacia: 'memoria',
        explicacion: 'De aquí sale desde cuándo y hasta cuándo hace falta cada recurso.',
      },
    ],
  };
}

const PARA_QUE: Readonly<Record<IdPase, string>> = {
  'mapa-de-sombras': 'Dibuja la escena desde la lámpara y apunta a qué distancia está lo primero que ve.',
  profundidad:
    'Apunta a qué distancia está lo más cercano de cada píxel, para no trabajar en lo que queda detrás.',
  geometria: 'Apunta de cada píxel su color, hacia dónde mira y de qué está hecho, sin iluminar nada.',
  oclusion: 'Calcula cuánta luz tapan los rincones. Sale con grano, porque mira pocos puntos.',
  difuminar: 'Promedia la oclusión con lo de alrededor y le quita el grano.',
  iluminar: 'Junta todo lo apuntado y calcula la luz de cada píxel una sola vez.',
  particulas:
    'Dibuja chispas y humo encima de la luz. Mira la profundidad para no pintarlas delante de una pared.',
  suavizar: 'Mezcla la luz con la del fotograma anterior y borra los dientes de sierra.',
  guardar: 'Copia el resultado para el suavizado del fotograma siguiente.',
  brillos: 'Coge lo que deslumbra, lo encoge y lo difumina.',
  tono: 'Lleva la luz, que no tiene límite, a lo que puede enseñar una pantalla.',
  revisar:
    'Pinta las normales en la imagen, en vez de lo que tocaba. Lo usa quien programa para buscar fallos.',
  presentar: 'Entrega la imagen a la pantalla.',
};

function relacionesDelPase({ barreras, pases }: Plan, cual: IdPase): readonly RelacionViva[] {
  const suyo = pases.find(({ id }) => id === cual);
  if (suyo === undefined) return [];
  return [
    ...suyo.lee.map((uno): RelacionViva => ({
      tipo: 'necesita',
      hacia: `recurso/${uno}`,
      explicacion: 'Lo lee.',
    })),
    ...suyo.escribe
      .filter((uno) => !suyo.lee.includes(uno))
      .map((uno): RelacionViva => ({
        tipo: 'alimenta',
        hacia: `recurso/${uno}`,
        explicacion: 'Lo escribe.',
      })),
    ...[...new Set(barreras.filter(({ espera }) => espera === cual).map(({ a }) => a))].map(
      (a): RelacionViva => ({
        tipo: 'espera',
        hacia: `pase/${a}`,
        explicacion: 'Hay una barrera entre los dos.',
      }),
    ),
  ];
}

function pase(estado: Estado, plan: Plan, cual: IdPase): PiezaViva | null {
  const suyo = declarados(estado, plan).find(({ id }) => id === cual);
  if (suyo === undefined) return null;
  const sobra = quitados(estado, plan).includes(cual);
  const hecho = estado.ejecutados.find((uno) => uno.pase === cual);
  const ultima = estado.averias.findLast((una) => una.pase === cual);
  let valor = 'Declarado';
  if (sobra) valor = 'Quitado: nadie mira lo que hace';
  else if (hecho !== undefined) valor = `De ${enMs(hecho.inicio)} a ${enMs(hecho.fin)}`;
  return {
    id: `pase/${cual}`,
    padre: 'grafo',
    nombre: NOMBRE_DE_PASE[cual],
    valor,
    explicacion: ultima === undefined ? PARA_QUE[cual] : `${PARA_QUE[cual]} ${narrarAveria(ultima)}`,
    categoria: 'implementacion',
    cifras: [
      enNumero('Lee', suyo.lee.length === 0 ? 'nada' : recursos(suyo.lee)),
      enNumero('Escribe', suyo.escribe.length === 0 ? 'nada' : recursos(suyo.escribe)),
      enNumero('Lo que tarda', enMs(suyo.dura), 'de ejemplo'),
    ],
    partes: [],
    relaciones: sobra || !yaCompilado(estado) ? [] : relacionesDelPase(plan, cual),
  };
}

function memoria(estado: Estado, plan: Plan): PiezaViva {
  const { pico, minimo, sueltas, aparte } = plan;
  const listo = yaCompilado(estado);
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria del fotograma',
    valor: listo ? enMiB(pico) : 'Sin repartir',
    explicacion: `Se reparte así: ${NOMBRE_DE_REPARTO[estado.reparto]}. Cada recurso ocupa su franja desde el primer pase que lo usa hasta el último.`,
    categoria: 'implementacion',
    cifras: listo
      ? [
          enNumero('Hace falta a la vez, en el peor momento', enMiB(minimo), 'por debajo no se puede'),
          enNumero('Si cada uno tuviera la suya', enMiB(sueltas)),
          enNumero('Aparte, lo que sobrevive', enMiB(aparte)),
        ]
      : [],
    partes: listo ? plan.estancias.map(({ recurso }) => `recurso/${recurso}`) : [],
    relaciones: [],
  };
}

/** Los recursos que tienen su propia memoria: la historia y la imagen de la pantalla. */
const deFuera = ({ pases, estancias }: Plan): readonly IdRecurso[] =>
  RECURSOS.filter(
    (uno) =>
      !estancias.some(({ recurso }) => recurso === uno) &&
      pases.some(({ lee, escribe }) => lee.includes(uno) || escribe.includes(uno)),
  );

const DURA: Readonly<Record<'fotograma' | 'sobrevive' | 'pantalla', string>> = {
  fotograma: 'Solo hace falta mientras se dibuja este fotograma.',
  sobrevive: 'Lo que se escribe hoy se lee en el fotograma siguiente, así que nadie puede usar su sitio.',
  pantalla: 'Su memoria la pone el sistema, y es la que se ve.',
};

function recurso(estado: Estado, plan: Plan, cual: IdRecurso): PiezaViva | null {
  if (!yaCompilado(estado)) return null;
  const estancia = plan.estancias.find((una) => una.recurso === cual);
  if (estancia === undefined && !deFuera(plan).includes(cual)) return null;
  const { ancho, alto, bytes, formato, vida } = FICHA[cual];
  const usan = plan.pases.filter(({ lee, escribe }) => lee.includes(cual) || escribe.includes(cual));
  const [primero] = usan;
  const ultimo = usan.at(-1);
  const vecinos = plan.estancias.filter(
    (otra) =>
      estancia !== undefined &&
      otra.recurso !== cual &&
      otra.pagina < estancia.pagina + estancia.paginas &&
      estancia.pagina < otra.pagina + otra.paginas,
  );
  return {
    id: `recurso/${cual}`,
    padre: estancia === undefined ? 'aparte' : 'memoria',
    nombre: enMayuscula(EL_RECURSO[cual]),
    valor: enMiB(paginasDe(cual)),
    explicacion:
      estancia !== undefined && vida === 'sobrevive'
        ? 'Tendría que durar hasta el fotograma siguiente, y nadie lo ha dicho. Se reparte como los demás.'
        : DURA[vida],
    categoria: 'implementacion',
    cifras: [
      enNumero(
        'Tamaño',
        `${cifra(ancho)} × ${cifra(alto)}`,
        `${contar(bytes, 'byte', 'bytes')} por píxel: ${formato}`,
      ),
      ...(primero === undefined || ultimo === undefined
        ? []
        : [enNumero('Desde', NOMBRE_DE_PASE[primero.id]), enNumero('Hasta', NOMBRE_DE_PASE[ultimo.id])]),
      ...(estancia === undefined ? [] : [enNumero('Empieza en', enMiB(estancia.pagina))]),
    ],
    partes: [],
    relaciones: vecinos.map(({ recurso: otro }) => ({
      tipo: 'compite',
      hacia: `recurso/${otro}`,
      explicacion: 'Usan las mismas páginas en momentos distintos.',
    })),
  };
}

function aparte(estado: Estado, plan: Plan): PiezaViva {
  const suyos = yaCompilado(estado) ? deFuera(plan) : [];
  return {
    id: 'aparte',
    padre: null,
    nombre: 'La memoria que no se comparte',
    valor: suyos.length === 0 ? 'Nada' : recursos(suyos),
    explicacion: 'Lo que tiene que seguir ahí cuando acabe el fotograma.',
    categoria: 'implementacion',
    partes: suyos.map((uno) => `recurso/${uno}`),
    relaciones: [],
  };
}

function tarjeta(estado: Estado, { pases }: Plan): PiezaViva {
  const { ejecutados, empezo, fotograma, averias } = estado;
  return {
    id: 'tarjeta',
    padre: null,
    nombre: 'La tarjeta gráfica',
    valor: `Fotograma ${cifra(fotograma + 1)}, ${enMs(finDe(estado) - empezo)}`,
    explicacion:
      'Recibe los pases en orden y empieza cada uno en cuanto puede, aunque el anterior no haya acabado. Solo espera donde haya una barrera.',
    categoria: 'ilustracion',
    cifras: [
      enNumero('Pases hechos', `${cifra(ejecutados.length)} de ${cifra(pases.length)}`),
      enNumero('Lecturas estropeadas', cifra(averias.length)),
    ],
    partes: [],
    relaciones: ejecutados.map(({ pase: hecho }) => ({
      tipo: 'transforma',
      hacia: `pase/${hecho}`,
      explicacion: 'Ya ha pasado por aquí.',
    })),
  };
}

function barreras(estado: Estado, plan: Plan): PiezaViva {
  const suyas = yaCompilado(estado) ? plan.barreras : [];
  const puestas = yaCompilado(estado) ? barrerasPuestas(plan, estado.sinBarreras).length : 0;
  return {
    id: 'barreras',
    padre: null,
    nombre: 'Las barreras',
    valor: contar(puestas, 'barrera', 'barreras'),
    explicacion:
      'Una barrera le dice a la tarjeta que no empiece un pase hasta que otro haya acabado y lo que escribió se pueda leer.',
    categoria: 'implementacion',
    partes: suyas.map(({ id }) => `barrera/${id}`),
    relaciones: [],
  };
}

const SI_FALTA = 'Sin ella puede estropearse. Si otra barrera ya obliga a esperar, no se nota.';

/** Lo que ocupaba antes ese sitio y usa el pase al que se espera. */
function loDeAntes({ estancias, pases }: Plan, { a, recurso }: Barrera): readonly IdRecurso[] {
  const nueva = estancias.find((una) => una.recurso === recurso);
  const usa = pases.find(({ id }) => id === a);
  if (nueva === undefined || usa === undefined) return [];
  return estancias
    .filter(
      (una) =>
        una.hasta < nueva.desde &&
        una.pagina < nueva.pagina + nueva.paginas &&
        nueva.pagina < una.pagina + una.paginas &&
        [...usa.lee, ...usa.escribe].includes(una.recurso),
    )
    .map((una) => una.recurso);
}

/** Con la memoria compartida, lo que peligra es lo que estaba, y no lo que llega. */
function loQueProtege(plan: Plan, suya: Barrera): readonly RelacionViva[] {
  if (suya.motivo !== 'sitio')
    return [{ tipo: 'protege', hacia: `recurso/${suya.recurso}`, explicacion: SI_FALTA }];
  return [
    ...loDeAntes(plan, suya).map((uno): RelacionViva => ({
      tipo: 'protege',
      hacia: `recurso/${uno}`,
      explicacion: `Está en ese sitio hasta que acabe el otro pase. ${SI_FALTA}`,
    })),
    { tipo: 'controla', hacia: `recurso/${suya.recurso}`, explicacion: 'Es lo que va a ocupar ese sitio.' },
  ];
}

function barrera({ sinBarreras }: Estado, plan: Plan, suya: Barrera): PiezaViva {
  const falta = sinBarreras.includes(suya.id);
  return {
    id: `barrera/${suya.id}`,
    padre: 'barreras',
    nombre: `«${NOMBRE_DE_PASE[suya.espera]}» espera a «${NOMBRE_DE_PASE[suya.a]}»`,
    valor: falta ? 'No está' : 'Puesta',
    explicacion: `${enMayuscula(EL_PASE(suya.espera))} espera ${aQueEspera(suya)}.`,
    categoria: 'implementacion',
    partes: [],
    relaciones: [
      ...loQueProtege(plan, suya),
      { tipo: 'espera', hacia: `pase/${suya.a}`, explicacion: 'Es quien tiene que acabar.' },
    ],
  };
}

export const piezas = (): readonly string[] => ['grafo', 'tarjeta', 'memoria', 'aparte', 'barreras'];

const buscar = <Nombre extends string>(lista: readonly Nombre[], texto: string): Nombre | undefined =>
  lista.find((uno) => uno === texto);

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const plan = planDe(estado);
  const [clase = '', ...resto] = id.split('/');
  const cual = resto.join('/');
  switch (clase) {
    case 'grafo':
      return id === 'grafo' ? grafo(estado, plan) : null;
    case 'tarjeta':
      return id === 'tarjeta' ? tarjeta(estado, plan) : null;
    case 'memoria':
      return id === 'memoria' ? memoria(estado, plan) : null;
    case 'aparte':
      return id === 'aparte' ? aparte(estado, plan) : null;
    case 'barreras':
      return id === 'barreras' ? barreras(estado, plan) : null;
    case 'pase': {
      const suyo = buscar(PASES, cual);
      return suyo === undefined ? null : pase(estado, plan, suyo);
    }
    case 'recurso': {
      const suyo = buscar(RECURSOS, cual);
      return suyo === undefined ? null : recurso(estado, plan, suyo);
    }
    case 'barrera': {
      const suya = yaCompilado(estado) ? plan.barreras.find((una) => una.id === cual) : undefined;
      return suya === undefined ? null : barrera(estado, plan, suya);
    }
    default:
      return null;
  }
}
