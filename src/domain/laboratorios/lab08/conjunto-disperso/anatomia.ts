/** Las piezas del conjunto: sus arrays, cada casilla y cada elemento, que cambia de casilla sin dejar de ser él. */
import type { IdPieza, IdTermino } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { cifrasDeAcceso } from '../comun/piezas.ts';
import type { Tramo } from '../comun/piezas.ts';
import type { Anatomia } from '../comun/taller.ts';
import { cuantas } from '../comun/texto.ts';
import { VACIA, casillaIdeal, direccion, disposicionDe, elementos, leer } from './modelo.ts';
import type { EstadoDelConjunto, Handle, Operacion, RegionConCasillas } from './modelo.ts';
import { handleAbre } from './planes.ts';
import type { Paso, Resultado } from './planes.ts';
import { piezaDeElemento } from './relato.ts';
import type { Estado } from './tipos.ts';

/** Con más casillas que estas, solo se enseñan las que tienen algo y las que toca la operación. */
const CASILLAS_A_LA_VISTA = 64;

const REGIONES = ['denso', 'disperso', 'generaciones', 'palabras', 'casillas'] as const;

const esRegion = (texto: string): texto is RegionConCasillas => REGIONES.some((region) => region === texto);

const tramoDe = (
  { configuracion }: EstadoDelConjunto,
  region: RegionConCasillas | 'n',
  indice: number,
): Tramo => {
  const disposicion = disposicionDe(configuracion);
  return { desde: direccion(disposicion, region, indice), bytes: disposicion[region].bytes };
};

const regionesDe = ({ configuracion }: EstadoDelConjunto): readonly RegionConCasillas[] => {
  const disposicion = disposicionDe(configuracion);
  return REGIONES.filter((region) => disposicion[region].casillas > 0);
};

/** Los índices de las casillas de una zona que se enseñan. */
function visibles({ datos, medida }: Estado, region: RegionConCasillas): readonly number[] {
  const { casillas, bytes } = disposicionDe(datos.configuracion)[region];
  if (casillas <= CASILLAS_A_LA_VISTA) return Array.from({ length: casillas }, (_, indice) => indice);
  const { desde } = tramoDe(datos, region, 0);
  const tocadas = medida.traza
    .filter((acceso) => acceso.direccion >= desde && acceso.direccion < desde + casillas * bytes)
    .map((acceso) => (acceso.direccion - desde) / bytes);
  const vacia = region === 'casillas' ? VACIA : region === 'palabras' ? 0 : null;
  const escritas = Object.entries(datos.memoria[region]).flatMap(([indice, contenido]) =>
    contenido === vacia ? [] : [Number(indice)],
  );
  return [...new Set([...escritas, ...tocadas])].sort((una, otra) => una - otra);
}

const estaALaVista = (estado: Estado, region: RegionConCasillas, indice: number): boolean =>
  visibles(estado, region).includes(indice);

/** La casilla en la que una búsqueda encuentra cada valor de la tabla hash. */
function dondeSeEncuentra(datos: EstadoDelConjunto, valor: number): number {
  const { casillas } = datos.configuracion;
  let casilla = casillaIdeal(valor, casillas);
  // El valor está en la tabla, así que la búsqueda acaba siempre.
  while (leer(datos, 'casillas', casilla) !== valor) casilla = (casilla + 1) % casillas;
  return casilla;
}

/** Los elementos que guarda una casilla: uno o ninguno, y hasta 32 en una palabra del mapa de bits. */
function elementosEn(datos: EstadoDelConjunto, region: RegionConCasillas, indice: number): readonly number[] {
  const contenido = leer(datos, region, indice);
  switch (region) {
    case 'denso':
      return indice < datos.memoria.n ? [contenido] : [];
    case 'casillas':
      return contenido !== VACIA && dondeSeEncuentra(datos, contenido) === indice ? [contenido] : [];
    case 'palabras':
      return Array.from({ length: 32 }, (_, bit) => bit)
        .filter((bit) => ((contenido >>> bit) & 1) === 1)
        .map((bit) => indice * 32 + bit);
    case 'disperso':
    case 'generaciones':
      return [];
  }
}

function casillaDelElemento(datos: EstadoDelConjunto, valor: number): IdPieza | null {
  switch (datos.configuracion.estructura) {
    case 'disperso': {
      const indice = elementos(datos).indexOf(valor);
      return indice === -1 ? null : `denso/${indice}`;
    }
    case 'bits': {
      const palabra = valor >>> 5;
      return ((leer(datos, 'palabras', palabra) >>> (valor & 31)) & 1) === 1 ? `palabras/${palabra}` : null;
    }
    case 'hash':
      return elementos(datos).includes(valor) ? `casillas/${dondeSeEncuentra(datos, valor)}` : null;
  }
}

const NOMBRES: Readonly<Record<RegionConCasillas, { nombre: string; ingles?: string; termino?: IdTermino }>> =
  {
    denso: { nombre: 'El array denso', ingles: 'dense', termino: 'conjunto-disperso' },
    disperso: { nombre: 'El array disperso', ingles: 'sparse', termino: 'conjunto-disperso' },
    generaciones: { nombre: 'Las generaciones', ingles: 'generation', termino: 'handle-con-generacion' },
    palabras: { nombre: 'El mapa de bits', ingles: 'bitmap' },
    casillas: { nombre: 'La tabla hash', ingles: 'hash table', termino: 'sondeo-lineal' },
  };

function explicarRegion(
  datos: EstadoDelConjunto,
  region: RegionConCasillas,
): { valor: string; explicacion: string } {
  const { memoria, configuracion } = datos;
  const { casillas } = disposicionDe(configuracion)[region];
  const total = elementos(datos).length;
  switch (region) {
    case 'denso':
      return {
        valor: `${numeroEscrito(memoria.n)} de ${numeroEscrito(casillas)} casillas cuentan`,
        explicacion: 'Guarda los elementos juntos, sin huecos, en el orden en que han quedado.',
      };
    case 'disperso':
      return {
        valor: `${numeroEscrito(casillas)} casillas`,
        explicacion:
          'Tiene una casilla por cada valor posible, y en ella el índice de `denso` donde habría que buscarlo.',
      };
    case 'generaciones':
      return {
        valor: `${numeroEscrito(casillas)} ranuras`,
        explicacion:
          `Un contador por ranura, de ${cuantas(configuracion.generacion, 'bit', 'bits')}. Sube cada vez que se destruye ` +
          `el objeto que hay en ella, y después del ${2 ** configuracion.generacion - 1} vuelve al 0.`,
      };
    case 'palabras':
      return {
        valor: `${cuantas(total, 'bit encendido', 'bits encendidos')} de ${numeroEscrito(configuracion.universo)}`,
        explicacion: 'Tiene un bit por cada valor posible, de 32 en 32: encendido si el valor está.',
      };
    case 'casillas':
      return {
        valor: `${numeroEscrito(total)} de ${numeroEscrito(casillas)} casillas ocupadas`,
        explicacion:
          'Cada valor va a la casilla que dice su hash o, si está ocupada, a la primera vacía que haya detrás.',
      };
  }
}

function examinarRegion(estado: Estado, region: RegionConCasillas): PiezaViva {
  const { nombre, ingles, termino } = NOMBRES[region];
  return {
    id: region,
    padre: null,
    nombre,
    ...(ingles === undefined ? {} : { ingles }),
    ...(termino === undefined ? {} : { termino }),
    ...explicarRegion(estado.datos, region),
    partes: visibles(estado, region).map((indice) => `${region}/${indice}`),
    relaciones: [],
  };
}

interface Contenido {
  readonly valor: string;
  readonly explicacion: string;
  readonly relaciones: readonly RelacionViva[];
}

function contarDenso(estado: Estado, indice: number, contenido: number): Contenido {
  const { n } = estado.datos.memoria;
  if (indice >= n)
    return {
      valor: `${numeroEscrito(contenido)}, y no cuenta`,
      explicacion: `Solo cuentan las casillas por debajo de \`n\`, que vale ${n}. Lo que haya aquí da igual.`,
      relaciones: [],
    };
  const apunta: readonly RelacionViva[] = estaALaVista(estado, 'disperso', contenido)
    ? [
        {
          tipo: 'apunta',
          hacia: `disperso/${contenido}`,
          explicacion: `Al llegar aquí se sabe a qué casilla de \`disperso\` hay que avisar si el ${numeroEscrito(contenido)} se mueve.`,
        },
      ]
    : [];
  return {
    valor: numeroEscrito(contenido),
    explicacion: `Guarda el ${numeroEscrito(contenido)}, y \`disperso[${contenido}]\` dice que está aquí.`,
    relaciones: apunta,
  };
}

function contarDisperso(estado: Estado, indice: number, contenido: number): Contenido {
  const { datos } = estado;
  const { n } = datos.memoria;
  const deNadie = datos.memoria.disperso[indice] === undefined;
  const origen = deNadie
    ? datos.configuracion.sinLimpiar
      ? 'Nadie ha escrito aquí: es lo que dejó en la memoria otro programa. '
      : 'Nadie ha escrito aquí desde que se puso la memoria a cero. '
    : '';
  if (contenido >= n)
    return {
      valor: numeroEscrito(contenido),
      explicacion: `${origen}Dice ${numeroEscrito(contenido)}, que no está por debajo de \`n\`, así que el ${numeroEscrito(indice)} no está en el conjunto.`,
      relaciones: [],
    };
  const alli = leer(datos, 'denso', contenido);
  return {
    valor: numeroEscrito(contenido),
    explicacion:
      alli === indice
        ? `Dice que el ${numeroEscrito(indice)} está en \`denso[${contenido}]\`, y allí está.`
        : `${origen}Dice que el ${numeroEscrito(indice)} está en \`denso[${contenido}]\`, pero allí está el ${numeroEscrito(alli)}: no hay que creerle.`,
    relaciones: [
      {
        tipo: 'apunta',
        hacia: `denso/${contenido}`,
        explicacion: `Es el único sitio donde podría estar el ${numeroEscrito(indice)}.`,
      },
    ],
  };
}

function contarCasilla(estado: Estado, region: RegionConCasillas, indice: number): Contenido {
  const { datos } = estado;
  const contenido = leer(datos, region, indice);
  switch (region) {
    case 'denso':
      return contarDenso(estado, indice, contenido);
    case 'disperso':
      return contarDisperso(estado, indice, contenido);
    case 'generaciones':
      return {
        valor: String(contenido),
        explicacion: `Un handle de la ranura ${indice} solo vale si lleva apuntado un ${contenido}.`,
        relaciones: [],
      };
    case 'palabras':
      return {
        valor: `0x${contenido.toString(16).padStart(8, '0')}`,
        explicacion: `Sus 32 bits dicen si están los valores del ${numeroEscrito(indice * 32)} al ${numeroEscrito(indice * 32 + 31)}.`,
        relaciones: [],
      };
    case 'casillas': {
      if (contenido === VACIA)
        return {
          valor: 'Vacía',
          explicacion: 'Una búsqueda que llega aquí se para: lo que busca no está más adelante.',
          relaciones: [],
        };
      const ideal = casillaIdeal(contenido, datos.configuracion.casillas);
      return {
        valor: numeroEscrito(contenido),
        explicacion:
          ideal === indice
            ? `Guarda el ${numeroEscrito(contenido)}, que cae aquí según su hash.`
            : `Guarda el ${numeroEscrito(contenido)}, que según su hash iba en la casilla ${ideal} y la encontró ocupada.`,
        relaciones: [],
      };
    }
  }
}

function examinarCasilla(estado: Estado, region: RegionConCasillas, indice: number): PiezaViva {
  const { valor, explicacion, relaciones } = contarCasilla(estado, region, indice);
  return {
    id: `${region}/${indice}`,
    padre: region,
    nombre: `\`${region}[${indice}]\``,
    valor,
    explicacion,
    cifras: cifrasDeAcceso(estado, tramoDe(estado.datos, region, indice)),
    partes: elementosEn(estado.datos, region, indice).map(piezaDeElemento),
    relaciones,
  };
}

function examinarElemento({ datos }: Estado, valor: number): PiezaViva | null {
  const padre = casillaDelElemento(datos, valor);
  if (padre === null) return null;
  const { handles, estructura } = datos.configuracion;
  const seMueve =
    estructura === 'bits'
      ? 'Su bit es siempre el mismo, entren o salgan otros.'
      : 'Puede cambiar de casilla cuando sale otro.';
  return {
    id: piezaDeElemento(valor),
    padre,
    nombre: handles ? `El objeto de la ranura ${valor}` : `El ${numeroEscrito(valor)}`,
    valor: 'Dentro',
    explicacion: handles
      ? 'Su ranura no cambia mientras vive, aunque el array denso la mueva de sitio.'
      : `Es uno de los elementos del conjunto. ${seMueve}`,
    partes: [],
    relaciones: [],
  };
}

function examinarN(estado: Estado): PiezaViva {
  const { n } = estado.datos.memoria;
  const { estructura } = estado.datos.configuracion;
  const disperso = estructura === 'disperso';
  return {
    id: 'n',
    padre: null,
    nombre: '`n`',
    valor: numeroEscrito(n),
    explicacion: disperso
      ? 'Cuántos elementos hay. Ponerla a cero vacía el conjunto sin tocar nada más.'
      : 'Cuántas casillas están ocupadas. Sirve para saber si cabe otro.',
    cifras: cifrasDeAcceso(estado, tramoDe(estado.datos, 'n', 0)),
    partes: [],
    relaciones: [
      disperso
        ? {
            tipo: 'controla',
            hacia: 'denso',
            explicacion: `Solo cuentan las casillas de \`denso\` por debajo de ${n}.`,
          }
        : { tipo: 'describe', hacia: 'casillas', explicacion: 'Cuenta las que tienen algo dentro.' },
    ],
  };
}

/** Los handles que se han repartido, en orden. */
export const repartidos = ({ terminadas }: Estado): readonly Handle[] =>
  terminadas.flatMap(({ resultado }) => (resultado.tipo === 'creado' ? [resultado.handle] : []));

/** Si el objeto que se creó con el handle número `orden` sigue vivo. */
export function sigueVivo(estado: Estado, orden: number): boolean {
  const todos = repartidos(estado);
  const suyo = todos[orden];
  return (
    suyo !== undefined &&
    todos.findLastIndex(({ ranura }) => ranura === suyo.ranura) === orden &&
    elementos(estado.datos).includes(suyo.ranura)
  );
}

function examinarHandle(estado: Estado, orden: number): PiezaViva | null {
  const handle = repartidos(estado)[orden];
  if (handle === undefined) return null;
  const { ranura, generacion } = handle;
  const vivo = sigueVivo(estado, orden);
  const abre = handleAbre(estado.datos, handle);
  const hacia = piezaDeElemento(ranura);
  const relaciones: readonly RelacionViva[] = abre
    ? [
        {
          tipo: 'apunta',
          hacia,
          explicacion: vivo
            ? 'Es el objeto para el que se repartió.'
            : 'El objeto para el que se repartió ya no existe, y el que ha ocupado su ranura no tiene nada que ver.',
        },
      ]
    : [];
  return {
    id: `handles/${orden + 1}`,
    padre: 'handles',
    nombre: `Handle ${orden + 1}`,
    valor: `Ranura ${ranura}, generación ${generacion}`,
    explicacion: vivo
      ? 'Su objeto sigue vivo y el handle lo abre.'
      : abre
        ? 'Su objeto se destruyó, y aun así abre algo: el objeto nuevo que ocupa la misma ranura.'
        : 'Su objeto se destruyó y el handle ya no abre nada.',
    termino: 'handle-con-generacion',
    cifras: [
      { nombre: 'Abre', valor: abre ? (vivo ? 'su objeto' : 'uno ajeno') : 'nada', categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones,
  };
}

function examinarHandles(estado: Estado): PiezaViva {
  const todos = repartidos(estado);
  return {
    id: 'handles',
    padre: null,
    nombre: 'Los handles repartidos',
    valor: cuantas(todos.length, 'handle', 'handles'),
    explicacion:
      'Los tiene el resto del programa. El almacén no sabe quién guarda cada uno, así que no puede avisar.',
    partes: todos.map((_, orden) => `handles/${orden + 1}`),
    relaciones: [],
  };
}

const NUMERO = /^(?:0|[1-9]\d*)$/u;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { datos } = estado;
  const { estructura, handles } = datos.configuracion;
  if (id === 'n') return estructura === 'bits' ? null : examinarN(estado);
  if (id === 'handles') return handles ? examinarHandles(estado) : null;
  const elemento = /^elemento-(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (elemento !== undefined) return examinarElemento(estado, Number(elemento));
  const [region = '', indice, ...sobra] = id.split('/');
  if (sobra.length > 0 || (indice !== undefined && !NUMERO.test(indice))) return null;
  if (region === 'handles') return handles ? examinarHandle(estado, Number(indice) - 1) : null;
  if (!esRegion(region) || !regionesDe(datos).includes(region)) return null;
  if (indice === undefined) return examinarRegion(estado, region);
  return estaALaVista(estado, region, Number(indice))
    ? examinarCasilla(estado, region, Number(indice))
    : null;
}

export const anatomia: Anatomia<EstadoDelConjunto, Operacion, Paso, Resultado> = {
  ocupa: (datos) => {
    const disposicion = disposicionDe(datos.configuracion);
    const zonas = regionesDe(datos).map((region) => ({
      desde: direccion(disposicion, region, 0),
      bytes: disposicion[region].casillas * disposicion[region].bytes,
    }));
    return datos.configuracion.estructura === 'bits' ? zonas : [tramoDe(datos, 'n', 0), ...zonas];
  },
  quienVive: (estado, { desde, bytes }) => {
    const { datos } = estado;
    const dentro = (tramo: Tramo): boolean =>
      tramo.desde < desde + bytes && desde < tramo.desde + tramo.bytes;
    const casillas = regionesDe(datos).flatMap((region) =>
      visibles(estado, region)
        .filter((indice) => dentro(tramoDe(datos, region, indice)))
        .map((indice) => `${region}/${indice}`),
    );
    return datos.configuracion.estructura !== 'bits' && dentro(tramoDe(datos, 'n', 0))
      ? ['n', ...casillas]
      : casillas;
  },
  piezas: ({ datos }) => [
    ...(datos.configuracion.estructura === 'bits' ? [] : ['n']),
    ...regionesDe(datos),
    ...(datos.configuracion.handles ? ['handles'] : []),
  ],
  examinar,
};
