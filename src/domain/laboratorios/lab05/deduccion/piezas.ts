/** Las piezas de la mesa del molde: qué es cada una, cuánto vale ahora y por qué. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { citar, codigo } from '../comun/citas.ts';
import type { Condicion } from '../comun/condiciones.ts';
import { tiposDeLosParametros } from '../comun/deduccion.ts';
import type { Deduccion } from '../comun/deduccion.ts';
import { escribirValor } from '../comun/huecos.ts';
import type { Construccion, LineaEstudiada } from '../comun/linea.ts';
import type { CapaPuesta } from '../comun/superponer.ts';
import { escribirTipo } from '../comun/tipos.ts';
import {
  capasDe,
  condicionesDe,
  CONSTRUCCION,
  contarCondicion,
  contarConstruccion,
  contarEleccion,
  contarFuncion,
  ELECCION,
  estudioDe,
  id,
  LINEA,
  nombreDeCondicion,
  nombreDePareja,
} from './hechos.ts';
import type { Estudio } from './hechos.ts';
import { escribirMolde } from './escribir.ts';
import type { Encajando } from './modelo.ts';

type DeDeduccion = Extract<LineaEstudiada, { clase: 'deduccion' }>;

/** Todo lo que hace falta para mirar una pieza de una candidata. */
interface Mirada {
  readonly estado: Encajando;
  readonly estudio: Estudio;
  readonly c: number;
  readonly suya: Deduccion;
}

const hecho = (estado: Encajando, cual: string): boolean => estado.hechos.includes(cual);
const texto = ({ hechos }: Estudio, cual: string): string =>
  hechos.find((uno) => uno.id === cual)?.texto ?? '';

export function examinar(estado: Encajando, pieza: IdPieza): PiezaViva | null {
  const estudio = estudioDe(estado);
  const { linea } = estudio;
  if (pieza === LINEA) return laLinea(estado, estudio);
  if (linea.clase === 'copia') return deLaCopia(estado, estudio, linea, pieza);
  if (linea.clase !== 'deduccion') return null;
  if (pieza === ELECCION) return linea.candidatas.length < 2 ? null : laEleccion(estado, linea);
  if (pieza === CONSTRUCCION)
    return linea.construccion === null ? null : laConstruccion(estado, linea.construccion);
  const [, que = '', ...numeros] = /^([a-z]+)-(\d+)(?:-(\d+))?(?:-(\d+))?$/u.exec(pieza) ?? [];
  const [c = -1, segundo, tercero] = numeros.map((uno: string | undefined) =>
    uno === undefined ? undefined : Number(uno) - 1,
  );
  const suya = linea.candidatas[c];
  if (suya === undefined) return null;
  const mirada: Mirada = { estado, estudio, c, suya };
  if (tercero !== undefined)
    return que === 'capa' && segundo !== undefined ? unaCapa(mirada, segundo, tercero) : null;
  if (segundo === undefined)
    return que === 'molde' ? elMolde(mirada) : que === 'funcion' ? laFuncion(mirada) : null;
  switch (que) {
    case 'pareja':
      return unaPareja(mirada, segundo);
    case 'hueco':
      return unHueco(mirada, segundo);
    case 'condicion':
      return unaCondicion(mirada, segundo);
    case 'llegada':
      return unaLlegada(mirada, segundo, linea.argumentos[segundo]?.texto ?? '');
    default:
      return null;
  }
}

// ─── La línea ───────────────────────────────────────────────────────────────────────────────────

const LO_QUE_SE_DEDUCE = {
  llamada:
    'El compilador compara cada parámetro con su argumento para saber qué va en los huecos de la plantilla.',
  variable:
    'El compilador trata `auto` como el hueco de una plantilla, y lo que hay detrás del `=`, como su argumento.',
  clase:
    'Detrás de una plantilla de clase sin `<…>`, el compilador prueba con sus constructores y con sus guías, como si fueran funciones.',
} as const;

function laLinea(estado: Encajando, { linea, hechos }: Estudio): PiezaViva {
  const partes =
    linea.clase === 'copia'
      ? ['expresion', 'variable']
      : linea.clase === 'fallo'
        ? []
        : [
            ...linea.candidatas.map((_, c) => id.molde(c)),
            ...(linea.candidatas.length < 2 ? [] : [ELECCION]),
            ...(linea.construccion === null ? [] : [CONSTRUCCION]),
          ];
  const acabada = estado.hechos.length === hechos.length;
  return {
    id: LINEA,
    padre: null,
    nombre: 'La línea',
    valor: acabada ? enQueAcaba(linea) : `${estado.hechos.length} de ${hechos.length} pasos`,
    explicacion:
      linea.clase === 'fallo'
        ? linea.fallo.regla === null
          ? linea.fallo.mensaje
          : `${linea.fallo.mensaje} Lo dice ${citar(linea.fallo.regla)}.`
        : linea.clase === 'copia'
          ? `En ${codigo(estado.linea)}, \`decltype(auto)\` copia el tipo de lo que hay detrás del \`=\`, sin moldes.`
          : `${codigo(estado.linea)}. ${LO_QUE_SE_DEDUCE[linea.que]}`,
    partes,
    relaciones: [],
  };
}

/** ¿Compila la línea? `null` si la mesa no lo sabe. */
export function compila(linea: LineaEstudiada): boolean | null {
  if (linea.clase === 'copia') return true;
  if (linea.clase === 'fallo') return linea.fallo.clase === 'limite' ? null : false;
  const { candidatas, eleccion, construccion } = linea;
  if (construccion !== null && construccion.clase !== 'sale')
    return construccion.clase === 'limite' ? null : false;
  if (eleccion.clase === 'una') return true;
  if (eleccion.clase === 'limite' || candidatas.some(({ fallo }) => fallo?.clase === 'limite')) return null;
  return false;
}

const enQueAcaba = (linea: LineaEstudiada): string => {
  const suyo = compila(linea);
  return suyo === null ? 'La mesa no lo sabe' : suyo ? 'Compila' : 'No compila';
};

function deLaCopia(
  estado: Encajando,
  estudio: Estudio,
  { nombre, dado, juicio, tipo }: Extract<LineaEstudiada, { clase: 'copia' }>,
  pieza: IdPieza,
): PiezaViva | null {
  if (pieza === 'expresion') {
    const mirada = hecho(estado, `${LINEA}/expresion`);
    return {
      id: 'expresion',
      padre: LINEA,
      nombre: codigo(dado),
      valor: mirada ? `${juicio.categoria} de tipo ${codigo(escribirTipo(juicio.tipo))}` : 'Sin mirar',
      explicacion: mirada ? texto(estudio, `${LINEA}/expresion`) : 'Todavía no se ha mirado qué es.',
      categoria: 'norma',
      partes: [],
      relaciones: [],
    };
  }
  if (pieza !== 'variable') return null;
  const escrita = hecho(estado, 'variable');
  return {
    id: 'variable',
    padre: LINEA,
    nombre: `La variable ${codigo(nombre)}`,
    valor: escrita ? codigo(escribirTipo(tipo, nombre)) : 'Sin tipo todavía',
    explicacion: escrita ? texto(estudio, 'variable') : 'Su tipo sale de lo que hay detrás del `=`.',
    categoria: 'norma',
    partes: [],
    relaciones: [{ tipo: 'necesita', hacia: 'expresion', explicacion: 'Su tipo es el de esta expresión.' }],
  };
}

function laEleccion(estado: Encajando, linea: DeDeduccion): PiezaViva {
  const { eleccion, candidatas } = linea;
  const hecha = hecho(estado, ELECCION);
  return {
    id: ELECCION,
    padre: LINEA,
    nombre: 'La que se queda con la llamada',
    valor: !hecha
      ? 'Por elegir'
      : eleccion.clase === 'una'
        ? candidatas
            .slice(eleccion.cual, eleccion.cual + 1)
            .map(({ molde }) => codigo(escribirMolde(molde)))
            .join('')
        : eleccion.clase === 'ambigua'
          ? 'Empatan'
          : eleccion.clase === 'ninguna'
            ? 'Ninguna'
            : 'La mesa no lo sabe',
    explicacion: hecha
      ? contarEleccion(linea)
      : `Hay ${candidatas.length} candidatas. Primero se deduce cada una por su cuenta, y entre las que valgan se elige.`,
    categoria: 'norma',
    partes: [],
    relaciones:
      hecha && eleccion.clase === 'una'
        ? [{ tipo: 'necesita', hacia: id.molde(eleccion.cual), explicacion: 'Es la que se llama.' }]
        : [],
  };
}

function laConstruccion(estado: Encajando, construccion: Construccion): PiezaViva {
  const hecha = hecho(estado, CONSTRUCCION);
  return {
    id: CONSTRUCCION,
    padre: LINEA,
    nombre: 'El objeto',
    valor: !hecha
      ? 'Sin construir'
      : construccion.clase === 'sale'
        ? codigo(escribirTipo(construccion.suya))
        : construccion.clase === 'error'
          ? 'No se puede construir'
          : 'La mesa no lo sabe',
    explicacion: hecha
      ? contarConstruccion(construccion)
      : 'Cuando ya se sabe qué clase es, se construye con uno de sus constructores.',
    categoria: 'norma',
    partes: [],
    relaciones: [
      { tipo: 'necesita', hacia: ELECCION, explicacion: 'Primero hay que saber de qué clase es.' },
    ],
  };
}

// ─── El molde y sus parejas ─────────────────────────────────────────────────────────────────────

const ORIGEN = {
  funcion: '',
  variable: '',
  constructor: ' Sale de un constructor.',
  guia: ' Es una guía de deducción: la ha escrito alguien para decir qué caja se quiere.',
  copia: ' Está siempre: es la que recibe otra caja igual.',
  agregado: ' La clase no tiene constructores, y se rellena dato a dato.',
} as const;

function elMolde({ estado, estudio, c, suya }: Mirada): PiezaViva {
  const { molde, parejas, tipo, fallo } = suya;
  const mio = id.molde(c);
  const suyos = estudio.hechos.filter((uno) => esDe(uno.id, c));
  const hechos = suyos.filter((uno) => hecho(estado, uno.id)).length;
  const acabado = hechos === suyos.length;
  const condiciones = condicionesDe(suya);
  return {
    id: mio,
    padre: LINEA,
    nombre: codigo(escribirMolde(molde)),
    valor: !acabado
      ? `${hechos} de ${suyos.length} pasos`
      : fallo === null
        ? 'Vale'
        : fallo.clase === 'limite'
          ? 'La mesa no lo sabe'
          : 'No vale',
    explicacion: `${molde.huecos.length === 0 ? 'No es una plantilla: no tiene huecos.' : `${molde.huecos.length === 1 ? 'Tiene un hueco' : `Tiene ${molde.huecos.length} huecos`}: ${molde.huecos.map(({ nombre }) => codigo(nombre)).join(', ')}.`}${ORIGEN[molde.origen]}${acabado && fallo !== null ? ` ${fallo.mensaje}` : ''}`,
    partes: [
      ...parejas.map((_, p) => id.pareja(c, p)),
      ...molde.huecos.map((_, h) => id.hueco(c, h)),
      ...condiciones.flatMap(({ padre }, k) => (padre === null ? [id.condicion(c, k)] : [])),
      ...(estudio.hechos.some((uno) => uno.id === id.funcion(c)) ? [id.funcion(c)] : []),
      ...(tipo?.parametros ?? []).flatMap((_, i) =>
        estudio.hechos.some((uno) => uno.id === id.llegada(c, i)) ? [id.llegada(c, i)] : [],
      ),
    ],
    relaciones: [],
  };
}

const esDe = (cual: string, c: number): boolean => new RegExp(`^[a-z]+-${c + 1}(?:[-/]|$)`, 'u').test(cual);

function unaPareja({ estado, estudio, c, suya }: Mirada, p: number): PiezaViva | null {
  const pareja = suya.parejas[p];
  if (pareja === undefined) return null;
  const mia = id.pareja(c, p);
  const capas = capasDe(pareja);
  const suyos = estudio.hechos.filter(
    (uno) => uno.pieza === mia || uno.pieza.startsWith(`${mia.replace('pareja', 'capa')}-`),
  );
  const hechos = suyos.filter((uno) => hecho(estado, uno.id));
  const arreglada = pareja.arreglos.length === 0 || hecho(estado, `${mia}/arreglo`);
  const choca = capas.some(({ capa }, k) => capa.encaje === 'choca' && hecho(estado, id.capa(c, p, k)));
  const superpuestos = `${codigo(escribirTipo(pareja.moldeListo))} encima de ${codigo(escribirTipo(pareja.tipoListo))}`;
  return {
    id: mia,
    padre: id.molde(c),
    nombre: nombreDePareja(pareja),
    valor:
      hechos.length === 0
        ? 'Sin encajar'
        : choca
          ? 'No encaja'
          : hechos.length < suyos.length
            ? superpuestos
            : pareja.puesta === null
              ? 'Sin huecos'
              : 'Encaja',
    explicacion: `${codigo(pareja.dado)} es un ${pareja.operando.categoria} de tipo ${codigo(escribirTipo(pareja.tipo))}.${arreglada ? ` ${pareja.arreglos.map(({ texto: suyo, regla }) => `${suyo} Lo dice ${citar(regla)}.`).join(' ')} Se pone ${superpuestos}.`.replaceAll('  ', ' ') : ''}`,
    categoria: 'norma',
    partes: capas.flatMap(({ padre }, k) => (padre === null ? [id.capa(c, p, k)] : [])),
    relaciones: [],
  };
}

const ENCAJES: Readonly<Record<CapaPuesta['encaje'], string>> = {
  coincide: 'Coinciden',
  igual: 'Coinciden',
  hueco: 'El hueco se lo queda',
  'sin-deducir': 'De aquí no se deduce',
  choca: 'No encajan',
};

function unaCapa({ estado, estudio, c, suya }: Mirada, p: number, k: number): PiezaViva | null {
  const pareja = suya.parejas[p];
  const capas = pareja === undefined ? [] : capasDe(pareja);
  const suyo = capas[k];
  if (suyo === undefined) return null;
  const { capa, padre } = suyo;
  const mia = id.capa(c, p, k);
  const puesta = hecho(estado, mia);
  const respuesta = capa.respuestas[0];
  return {
    id: mia,
    padre: padre === null ? id.pareja(c, p) : id.capa(c, p, padre),
    nombre: `${codigo(capa.molde)} sobre ${codigo(capa.debajo)}`,
    valor: !puesta
      ? 'Sin apoyar'
      : respuesta === undefined
        ? ENCAJES[capa.encaje]
        : codigo(`${respuesta.hueco} = ${escribirValor(respuesta.valor)}`),
    explicacion: puesta ? texto(estudio, mia) : 'El molde todavía no ha llegado a esta capa.',
    categoria: 'norma',
    partes: capas.flatMap(({ padre: suPadre }, cual) => (suPadre === k ? [id.capa(c, p, cual)] : [])),
    relaciones: puesta
      ? capa.respuestas.map(({ hueco }) => ({
          tipo: 'describe' as const,
          matiz: 'dice',
          hacia: id.hueco(
            c,
            suya.molde.huecos.findIndex(({ nombre }) => nombre === hueco),
          ),
          explicacion: 'De aquí sale lo que va en ese hueco.',
        }))
      : [],
  };
}

/** Lo que ha dicho cada pareja de un hueco, con lo que ya se ha apoyado. */
function loDicho({ estado, c, suya }: Mirada, nombre: string): readonly string[] {
  return suya.parejas.flatMap((pareja, p) =>
    capasDe(pareja).flatMap(({ capa }, k) =>
      hecho(estado, id.capa(c, p, k))
        ? capa.respuestas.flatMap(({ hueco, valor }) => (hueco === nombre ? [escribirValor(valor)] : []))
        : [],
    ),
  );
}

function unHueco(mirada: Mirada, h: number): PiezaViva | null {
  const { estado, estudio, c, suya } = mirada;
  const hueco = suya.molde.huecos[h];
  if (hueco === undefined) return null;
  const mio = id.hueco(c, h);
  const relleno = suya.rellenos.find((uno) => uno.hueco.nombre === hueco.nombre);
  const decidido = hecho(estado, mio);
  const dicho = [...new Set(loDicho(mirada, hueco.nombre))];
  return {
    id: mio,
    padre: id.molde(c),
    nombre: `El hueco ${codigo(hueco.nombre)}`,
    valor: decidido
      ? relleno === undefined
        ? 'Sin respuesta'
        : codigo(escribirValor(relleno.valor))
      : dicho.length === 0
        ? 'Vacío'
        : `Se dice ${dicho.map(codigo).join(' y ')}`,
    explicacion: decidido
      ? texto(estudio, mio)
      : `Es ${hueco.forma === 'tipo' ? (hueco.paquete ? 'un paquete: caben los tipos que hagan falta' : 'un tipo que hay que averiguar') : 'un número que hay que averiguar'}. Se decide cuando han hablado todas las parejas.`,
    categoria: 'norma',
    partes: [],
    relaciones: [],
  };
}

const ESTADOS: Readonly<Record<Condicion['estado'], string>> = {
  cumple: 'Se cumple',
  falla: 'No se cumple',
  'sin-mirar': 'No hace falta mirarla',
  'no-se-sabe': 'La mesa no lo sabe',
};

function unaCondicion({ estado, c, suya }: Mirada, k: number): PiezaViva | null {
  const todas = condicionesDe(suya);
  const suyo = todas[k];
  if (suyo === undefined) return null;
  const { condicion, padre } = suyo;
  const dentro = todas.flatMap(({ padre: suPadre }, cual) => (suPadre === k ? [cual] : []));
  const abierta = hecho(estado, id.condicion(c, k));
  const mirada = abierta && deDentro(todas, k).every((cual) => hecho(estado, id.condicion(c, cual)));
  return {
    id: id.condicion(c, k),
    padre: padre === null ? id.molde(c) : id.condicion(c, padre),
    nombre: nombreDeCondicion(condicion),
    valor: mirada ? ESTADOS[condicion.estado] : abierta ? 'Se mira por dentro' : 'Sin comprobar',
    explicacion: abierta
      ? contarCondicion(condicion)
      : 'Se comprueba cuando todos los huecos tienen su valor.',
    categoria: 'norma',
    partes: dentro.map((cual) => id.condicion(c, cual)),
    relaciones: [],
  };
}

function deDentro(todas: ReturnType<typeof condicionesDe>, k: number): readonly number[] {
  return todas.flatMap(({ padre }, cual) => (padre === k ? [cual, ...deDentro(todas, cual)] : []));
}

function laFuncion({ estado, estudio, c, suya }: Mirada): PiezaViva | null {
  const mia = id.funcion(c);
  if (!estudio.hechos.some((uno) => uno.id === mia)) return null;
  const { tipo, molde } = suya;
  const escrita = hecho(estado, mia);
  const deVariables = molde.origen === 'variable';
  const parametros = tiposDeLosParametros(suya).map((suyo, i) =>
    escribirTipo(suyo, deVariables ? (molde.parametros[i]?.nombre ?? '') : ''),
  );
  const loQueSale = deVariables
    ? parametros.map(codigo).join(' y ')
    : molde.origen !== 'funcion' && tipo !== null && tipo.devuelve !== null
      ? codigo(escribirTipo(tipo.devuelve))
      : codigo(`${molde.nombre}(${parametros.join(', ')})`);
  return {
    id: mia,
    padre: id.molde(c),
    nombre: 'Lo que sale del molde',
    valor: !escrita ? 'Sin escribir' : tipo === null ? 'No puede existir' : loQueSale,
    explicacion: !escrita
      ? 'Con los huecos llenos, la plantilla se convierte en una función de verdad.'
      : tipo === null
        ? texto(estudio, mia)
        : contarFuncion(suya),
    categoria: 'norma',
    partes: [],
    relaciones: molde.huecos.map((_, h) => ({
      tipo: 'necesita' as const,
      hacia: id.hueco(c, h),
      explicacion: 'Lleva puesto lo que hay en este hueco.',
    })),
  };
}

function unaLlegada({ estado, estudio, c, suya }: Mirada, i: number, dado: string): PiezaViva | null {
  const mia = id.llegada(c, i);
  if (!estudio.hechos.some((uno) => uno.id === mia)) return null;
  const parametro = suya.tipo?.parametros[i]?.tipo;
  if (parametro === undefined) return null;
  const pasada = hecho(estado, mia);
  const { fallo } = suya;
  const falla =
    fallo !== null &&
    (fallo.parejas.length === 0 || fallo.parejas.some((cual) => suya.parejas[cual]?.argumento === i));
  return {
    id: mia,
    padre: id.molde(c),
    nombre: `${codigo(dado)} en ${codigo(escribirTipo(parametro))}`,
    valor: !pasada
      ? 'Sin pasar'
      : !falla
        ? 'Llega'
        : fallo.clase === 'limite'
          ? 'La mesa no lo sabe'
          : 'No llega',
    explicacion: pasada ? texto(estudio, mia) : 'Se mira cuando la función ya tiene sus tipos.',
    categoria: 'norma',
    partes: [],
    relaciones: [
      { tipo: 'necesita', hacia: id.funcion(c), explicacion: 'El parámetro es uno de los de esta función.' },
    ],
  };
}
