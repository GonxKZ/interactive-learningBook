/**
 * Lo que pasa en una línea en la que hay que deducir algo, paso a paso: se arregla cada pareja, el patrón se
 * apoya sobre el tipo, se juntan las respuestas, se comprueba lo que se exige y se escribe la función que sale.
 *
 * El motor de `comun/` lo calcula de una vez, y aquí se convierte en una lista de hechos. Una pareja no mira a
 * las demás ([temp.deduct.type] ¶2), así que cada una va por su lado. Lo de después espera a que estén todas.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { citar, codigo } from '../comun/citas.ts';
import type { Condicion } from '../comun/condiciones.ts';
import type { Conversion } from '../comun/conversiones.ts';
import { tiposDeLosParametros } from '../comun/deduccion.ts';
import type { Argumento, Deduccion, Pareja, Relleno } from '../comun/deduccion.ts';
import { escribirValor } from '../comun/huecos.ts';
import { estudiarLinea } from '../comun/linea.ts';
import type { Construccion, LineaEstudiada } from '../comun/linea.ts';
import type { CapaPuesta } from '../comun/superponer.ts';
import { escribirTipo } from '../comun/tipos.ts';
import type { Encajando } from './modelo.ts';
import { escribirMolde } from './escribir.ts';

// ─── Lo que pasa, en orden ──────────────────────────────────────────────────────────────────────

export interface Hecho {
  readonly id: string;
  /** La pieza que lo hace: pulsarla lo adelanta. */
  readonly pieza: IdPieza;
  readonly tocadas: readonly IdPieza[];
  readonly describir: string;
  readonly texto: string;
  /** Lo que tiene que haber pasado antes. */
  readonly tras: readonly string[];
}

/** Una capa con su sitio dentro de la pareja. */
export interface CapaConSitio {
  readonly capa: CapaPuesta;
  readonly padre: number | null;
}
export interface CondicionConSitio {
  readonly condicion: Condicion;
  readonly padre: number | null;
}

export interface Estudio {
  readonly linea: LineaEstudiada;
  readonly hechos: readonly Hecho[];
}

/** Las capas de una pareja, de fuera hacia dentro. */
export function capasDe({ puesta }: Pareja): readonly CapaConSitio[] {
  const todas: CapaConSitio[] = [];
  const bajar = (capa: CapaPuesta, padre: number | null): void => {
    const suyo = todas.push({ capa, padre }) - 1;
    for (const dentro of capa.dentro) bajar(dentro, suyo);
  };
  if (puesta !== null) bajar(puesta, null);
  return todas;
}

/** Lo que exige una plantilla, abierto hasta el final. */
export function condicionesDe({ condiciones }: Pick<Deduccion, 'condiciones'>): readonly CondicionConSitio[] {
  const todas: CondicionConSitio[] = [];
  const abrir = (condicion: Condicion, padre: number | null): void => {
    const suyo = todas.push({ condicion, padre }) - 1;
    for (const dentro of condicion.dentro) abrir(dentro, suyo);
  };
  for (const condicion of condiciones) abrir(condicion, null);
  return todas;
}

export const LINEA = 'linea';
export const ELECCION = 'eleccion';
export const CONSTRUCCION = 'construccion';
export const id = {
  molde: (c: number): IdPieza => `molde-${c + 1}`,
  pareja: (c: number, p: number): IdPieza => `pareja-${c + 1}-${p + 1}`,
  capa: (c: number, p: number, k: number): IdPieza => `capa-${c + 1}-${p + 1}-${k + 1}`,
  hueco: (c: number, h: number): IdPieza => `hueco-${c + 1}-${h + 1}`,
  condicion: (c: number, k: number): IdPieza => `condicion-${c + 1}-${k + 1}`,
  funcion: (c: number): IdPieza => `funcion-${c + 1}`,
  llegada: (c: number, i: number): IdPieza => `llegada-${c + 1}-${i + 1}`,
} as const;

const conRegla = (texto: string, regla: string | null): string =>
  regla === null ? texto : `${texto} Lo dice ${citar(regla)}.`;

/** Lo que se le ha hecho a la pareja. Si dos cosas seguidas las dice el mismo párrafo, se cita una vez. */
export const contarArreglos = ({ arreglos }: Pareja): string =>
  arreglos
    .map(({ texto, regla }, cual) => conRegla(texto, arreglos[cual + 1]?.regla === regla ? null : regla))
    .join(' ');

export const nombreDePareja = ({ escrito, dado }: Pareja): string =>
  `${codigo(escrito)} sobre ${codigo(dado)}`;

/** El hueco del que se habla cuando la deducción se para antes de llenarlos todos. */
export function elQueFalta({ molde, rellenos, fallo }: Deduccion): number | null {
  if (fallo?.clase !== 'discrepan' && fallo?.clase !== 'sin-respuesta') return null;
  const cual = molde.huecos.findIndex(({ nombre }) => !rellenos.some(({ hueco }) => hueco.nombre === nombre));
  return cual === -1 ? null : cual;
}

const ORIGENES: Readonly<
  Record<Relleno['origen'], (nombre: string, valor: string, cuantas: number) => string>
> = {
  deducido: (nombre, valor, cuantas) =>
    cuantas < 2
      ? `De ${nombre} solo habla una pareja, y dice ${valor}.`
      : `Todas las parejas que hablan de ${nombre} dicen lo mismo: ${valor}.`,
  contado: (nombre, valor) => `${nombre} es ${valor}: son los elementos que hay en la lista.`,
  escrito: (nombre, valor) =>
    `${nombre} es ${valor} porque lo pone entre \`<\` y \`>\`. Lo escrito no se deduce.`,
  ampliado: (nombre, valor) =>
    `${nombre} empieza por lo que pone entre \`<\` y \`>\`, y sigue con lo que se ha deducido: ${valor}.`,
  omision: (nombre, valor) =>
    `De ${nombre} no ha dicho nada nadie, y se queda con su valor por omisión: ${valor}.`,
  vacio: (nombre) => `Para el paquete ${nombre} no ha llegado ningún argumento, y se queda vacío.`,
  'no-ultimo': (nombre) =>
    `El paquete ${nombre} no es el último parámetro. Entonces no se deduce, y se queda vacío. Lo dice ${citar('[temp.deduct.type] ¶5.7')}.`,
};

export const contarRelleno = ({ hueco, valor, origen, parejas }: Relleno): string =>
  hueco.paquete && origen === 'deducido'
    ? `En el paquete ${codigo(hueco.nombre)} va, por orden, lo que se ha dicho de él: ${codigo(escribirValor(valor))}.`
    : ORIGENES[origen](codigo(hueco.nombre), codigo(escribirValor(valor)), parejas.length);

export function contarLlegada(
  { texto, operando }: Pick<Argumento, 'texto' | 'operando'>,
  conversion: Conversion | null,
  parametro: string,
): string {
  const [dado, suyo] = [codigo(texto), codigo(parametro)];
  if (conversion === null) return `${dado} llena ${suyo} elemento a elemento.`;
  const { enlace, rango, califica } = conversion;
  if (rango === 'puntos') return `${dado} cae en los \`...\`, que aceptan cualquier cosa.`;
  if (enlace !== null) {
    if (enlace.aUnTemporal) return `${suyo} se liga a un temporal hecho con ${dado}.`;
    return operando?.categoria === 'prvalue'
      ? `${suyo} se liga a un temporal en el que se guarda ${dado}.`
      : `${suyo} se liga a ${dado}, sin copiar nada.`;
  }
  const desde = operando?.tipo.clase;
  if (rango === 'exacta' && desde === 'array')
    return `De ${dado} llega un puntero a su primer elemento: ${suyo}.`;
  if (rango === 'exacta' && desde === 'funcion') return `De ${dado} llega un puntero: ${suyo}.`;
  if (rango === 'exacta')
    return califica
      ? `${dado} llega a ${suyo}, que además promete no cambiar lo que hay detrás.`
      : `${dado} llega a ${suyo} tal como es.`;
  return `${dado} se convierte en ${suyo}.`;
}

const LO_QUE_SALE = {
  llamada: 'Escribir la función que sale',
  variable: 'Escribir el tipo que sale',
  clase: 'Escribir la clase que sale',
} as const;

/** Los hechos de una candidata, y el último de cada pareja: lo de después espera a esos. */
function hechosDe(
  c: number,
  deduccion: Deduccion,
  argumentos: readonly Argumento[],
  queEs: Extract<LineaEstudiada, { clase: 'deduccion' }>['que'],
): readonly Hecho[] {
  const { molde, parejas, rellenos, fallo, tipo } = deduccion;
  const hechos: Hecho[] = [];
  const poner = (hecho: Hecho): string => {
    hechos.push(hecho);
    return hecho.id;
  };
  const elMolde = id.molde(c);
  const escrito = codigo(escribirMolde(molde));
  const queFalla = fallo === null ? '' : conRegla(fallo.mensaje, fallo.regla);
  if (
    parejas.length === 0 &&
    (fallo?.clase === 'cuantos' || (fallo?.clase === 'sustitucion' && tipo === null))
  )
    return [
      {
        id: `${elMolde}/no-vale`,
        pieza: elMolde,
        tocadas: [elMolde],
        describir: `Mirar ${escrito}`,
        texto: queFalla,
        tras: [],
      },
    ];
  const finales = parejas.map((pareja, p) => {
    const suya = id.pareja(c, p);
    let ultimo: string[] = [];
    if (pareja.arreglos.length > 0)
      ultimo = [
        poner({
          id: `${suya}/arreglo`,
          pieza: suya,
          tocadas: [suya],
          describir: `Preparar la pareja ${nombreDePareja(pareja)}`,
          texto: contarArreglos(pareja),
          tras: [],
        }),
      ];
    for (const [k, { capa }] of capasDe(pareja).entries()) {
      const deCapa = id.capa(c, p, k);
      const huecos = capa.respuestas.map(({ hueco }) =>
        id.hueco(
          c,
          molde.huecos.findIndex(({ nombre }) => nombre === hueco),
        ),
      );
      ultimo = [
        poner({
          id: deCapa,
          pieza: deCapa,
          tocadas: [suya, deCapa, ...huecos],
          describir: `Apoyar ${codigo(capa.molde)} sobre ${codigo(capa.debajo)}`,
          texto: `${codigo(capa.molde)} sobre ${codigo(capa.debajo)}. ${conRegla(capa.porque, ['coincide', 'igual'].includes(capa.encaje) || capa.limite === true ? null : capa.regla)}`,
          tras: ultimo,
        }),
      ];
    }
    if (pareja.puesta === null)
      ultimo = [
        poner({
          id: `${suya}/sin-huecos`,
          pieza: suya,
          tocadas: [suya],
          describir: `Mirar la pareja ${nombreDePareja(pareja)}`,
          texto: `En ${codigo(pareja.escrito)} no queda ningún hueco, así que de ${codigo(pareja.dado)} no se deduce nada. Ya se verá si llega.`,
          tras: ultimo,
        }),
      ];
    return ultimo;
  });
  // Lo que sigue necesita a todas las parejas.
  let antes: readonly string[] = finales.flat();
  const seguir = (hecho: Omit<Hecho, 'tras'>): void => {
    antes = [poner({ ...hecho, tras: antes })];
  };
  if (fallo?.clase === 'choca') {
    seguir({
      id: `${elMolde}/no-vale`,
      pieza: elMolde,
      tocadas: [elMolde],
      describir: `Descartar ${escrito}`,
      texto: `${escrito} se descarta: hay una pareja que no encaja, y ningún valor de los huecos lo arregla.`,
    });
    return hechos;
  }
  if (fallo?.clase === 'limite' && fallo.parejas.length > 0 && tipo === null) {
    seguir({
      id: `${elMolde}/no-vale`,
      pieza: elMolde,
      tocadas: [elMolde],
      describir: `Dejar ${escrito}`,
      texto: queFalla,
    });
    return hechos;
  }
  const parado = elQueFalta(deduccion);
  for (const [h, { nombre }] of molde.huecos.entries()) {
    const relleno = rellenos.find(({ hueco }) => hueco.nombre === nombre);
    const suyo = id.hueco(c, h);
    if (relleno === undefined && h !== parado) continue;
    seguir({
      id: suyo,
      pieza: suyo,
      tocadas: [suyo],
      describir: `Decidir ${codigo(nombre)}`,
      texto: relleno === undefined ? queFalla : contarRelleno(relleno),
    });
    if (relleno === undefined) return hechos;
  }
  const condiciones = condicionesDe(deduccion);
  for (const [k, { condicion }] of condiciones.entries()) {
    const suya = id.condicion(c, k);
    seguir({
      id: suya,
      pieza: suya,
      tocadas: [suya, ...antecesoresDe(condiciones, k).map((cual) => id.condicion(c, cual))],
      describir: `Comprobar ${nombreDeCondicion(condicion)}`,
      texto: contarCondicion(condicion),
    });
  }
  const funcion = id.funcion(c);
  if (tipo === null) {
    if (fallo?.clase === 'condicion' || fallo?.clase === 'limite')
      seguir({
        id: `${elMolde}/no-vale`,
        pieza: elMolde,
        tocadas: [elMolde],
        describir: `Descartar ${escrito}`,
        texto: queFalla,
      });
    else
      seguir({
        id: funcion,
        pieza: funcion,
        tocadas: [funcion],
        describir: LO_QUE_SALE[queEs],
        texto: queFalla,
      });
    return hechos;
  }
  seguir({
    id: funcion,
    pieza: funcion,
    tocadas: [funcion],
    describir: LO_QUE_SALE[queEs],
    texto: contarFuncion(deduccion),
  });
  for (const [i, dado] of argumentos.entries()) {
    const parametro = tipo.parametros[i]?.tipo;
    const suya = id.llegada(c, i);
    const llega = deduccion.llegadas[i];
    const falla = llega === undefined;
    seguir({
      id: suya,
      pieza: suya,
      tocadas: [suya, funcion],
      describir: `Pasar ${codigo(dado.texto)}`,
      texto: falla
        ? queFalla
        : contarLlegada(dado, llega, parametro === undefined ? '...' : escribirTipo(parametro)),
    });
    if (falla) break;
  }
  return hechos;
}

function antecesoresDe(todas: readonly CondicionConSitio[], cual: number): readonly number[] {
  const suyos: number[] = [];
  for (let padre = todas[cual]?.padre ?? null; padre !== null; padre = todas[padre]?.padre ?? null)
    suyos.push(padre);
  return suyos;
}

const COMO_ACABA: Readonly<Record<Exclude<Condicion['estado'], 'no-se-sabe'>, string>> = {
  cumple: 'Se cumple.',
  falla: 'No se cumple.',
  'sin-mirar': 'Ya no hace falta mirarla.',
};

/** Un `requires` entero es largo: por fuera basta con saber qué recibe. */
const porFuera = ({ clase }: Condicion, texto: string): string =>
  codigo(clase === 'requiere' ? texto.replace(/\{.*\}$/su, '{ … }') : texto);

/** Como se escribió. Con los tipos puestos ya se vería lo que sale. */
export const nombreDeCondicion = (condicion: Condicion): string =>
  porFuera(condicion, condicion.escrita ?? condicion.texto);

export function contarCondicion(condicion: Condicion): string {
  const { estado, porque, dentro, regla } = condicion;
  const inicio = `${porFuera(condicion, condicion.texto)}. ${porque}`;
  if (dentro.length > 0 || estado === 'no-se-sabe') return inicio;
  const cita = regla === null || estado === 'sin-mirar' ? '' : ` Lo dice ${citar(regla)}.`;
  return `${inicio} ${COMO_ACABA[estado]}${cita}`;
}

export function contarFuncion({ molde, rellenos, tipo }: Deduccion): string {
  if (tipo === null) return '';
  const con = rellenos
    .map(({ hueco, valor }) => codigo(`${hueco.nombre} = ${escribirValor(valor)}`))
    .join(' y ');
  const parametros = tiposDeLosParametros({ molde, tipo }).map((suyo) => escribirTipo(suyo));
  const lista = [...parametros, ...(tipo.variadica ? ['...'] : [])].join(', ');
  if (molde.origen !== 'funcion' && tipo.devuelve !== null)
    return `${con === '' ? 'Sale' : `Con ${con}, sale`} ${codigo(escribirTipo(tipo.devuelve))}.`;
  if (molde.origen === 'variable')
    return `Con ${con}, ${molde.parametros.map(({ nombre }, i) => `${codigo(nombre ?? '')} es de tipo ${codigo(parametros[i] ?? '')}`).join(' y ')}.`;
  return `${con === '' ? 'Los parámetros quedan' : `Con ${con}, los parámetros quedan`} así: ${codigo(`${molde.nombre}(${lista})`)}.`;
}

function hechosDeLaLinea(linea: LineaEstudiada): readonly Hecho[] {
  if (linea.clase === 'fallo')
    return [
      {
        id: `${LINEA}/fallo`,
        pieza: LINEA,
        tocadas: [LINEA],
        describir: 'Leer la línea',
        texto: conRegla(linea.fallo.mensaje, linea.fallo.regla),
        tras: [],
      },
    ];
  if (linea.clase === 'copia') return hechosDeLaCopia(linea);
  const { candidatas, argumentos, que } = linea;
  const hechos = candidatas.flatMap((una, c) => hechosDe(c, una, argumentos, que));
  const contra = new Set(hechos.flatMap(({ tras }) => tras));
  const ultimos = hechos.flatMap(({ id: suyo }) => (contra.has(suyo) ? [] : [suyo]));
  if (candidatas.length < 2) return [...hechos, ...elUso(linea, ultimos)];
  const { construccion } = linea;
  return [
    ...hechos,
    {
      id: ELECCION,
      pieza: ELECCION,
      tocadas: [ELECCION, ...candidatas.map((_, c) => id.molde(c))],
      describir: 'Elegir entre las que valen',
      texto: contarEleccion(linea),
      tras: ultimos,
    },
    ...elUso(linea, [ELECCION]),
    ...(construccion === null
      ? []
      : [
          {
            id: CONSTRUCCION,
            pieza: CONSTRUCCION,
            tocadas: [CONSTRUCCION],
            describir: `Construir ${codigo(escribirTipo(construccion.suya))}`,
            texto: contarConstruccion(construccion, hayGuias(linea)),
            tras: [ELECCION],
          },
        ]),
  ];
}

/** Ya elegida, puede que no se pueda usar. Solo se cuenta si pasa. */
function elUso(
  { eleccion, uso }: Extract<LineaEstudiada, { clase: 'deduccion' }>,
  tras: readonly string[],
): readonly Hecho[] {
  if (uso === null || eleccion.clase !== 'una') return [];
  const pieza = id.molde(eleccion.cual);
  const texto = conRegla(uso.mensaje, uso.regla);
  return [{ id: 'uso', pieza, tocadas: [pieza], describir: 'Usar la que se ha elegido', texto, tras }];
}

export const hayGuias = ({
  candidatas,
}: Pick<Extract<LineaEstudiada, { clase: 'deduccion' }>, 'candidatas'>): boolean =>
  candidatas.some(({ molde }) => molde.origen === 'guia');

export function contarEleccion({
  candidatas,
  eleccion,
}: Extract<LineaEstudiada, { clase: 'deduccion' }>): string {
  const escrita = (c: number): string => {
    const suya = candidatas[c];
    return suya === undefined ? '' : codigo(escribirMolde(suya.molde));
  };
  switch (eleccion.clase) {
    case 'una':
      return `Se queda con la llamada ${escrita(eleccion.cual)}. ${conRegla(eleccion.porque, eleccion.regla)}`;
    case 'ninguna':
      return 'Ninguna vale, y la línea no compila. Lo dice `[over.match.general]` ¶3.';
    case 'ambigua':
      return `${eleccion.entre.map(escrita).join(' y ')} empatan. ${eleccion.porque} El compilador no elige por ti, y la línea no compila. Lo dice \`[over.match.best.general]\` ¶3.`;
    case 'limite':
      return eleccion.mensaje;
  }
}

/** El objeto que se construye. Con guías de por medio se recuerda que ya han hecho su trabajo. */
export function contarConstruccion(construccion: Construccion, conGuias: boolean): string {
  const suya = codigo(escribirTipo(construccion.suya));
  if (construccion.clase !== 'sale') return conRegla(construccion.mensaje, construccion.regla);
  const { con } = construccion;
  if (con === null) return `La clase es ${suya}, y el objeto se construye a partir de otro igual.`;
  if (con.molde.origen === 'agregado')
    return `La clase es ${suya}. No tiene constructores, y sus datos se rellenan en orden.`;
  const recibe = tiposDeLosParametros(con).map((tipo) => escribirTipo(tipo));
  return `${conGuias ? 'Las guías ya no cuentan. ' : ''}La clase es ${suya}, y el objeto lo hace su constructor ${codigo(`${con.molde.nombre}(${recibe.join(', ')})`)}.`;
}

function hechosDeLaCopia({
  nombre,
  dado,
  juicio,
  tipo,
}: Extract<LineaEstudiada, { clase: 'copia' }>): readonly Hecho[] {
  const expresion = `${LINEA}/expresion`;
  const { declarado } = juicio;
  const esMiembro = /[.>]\s*\w+$/u.test(dado);
  return [
    {
      id: expresion,
      pieza: 'expresion',
      tocadas: ['expresion'],
      describir: `Mirar ${codigo(dado)}`,
      texto:
        declarado !== null
          ? `${codigo(dado)} es ${esMiembro ? 'el nombre de un miembro' : 'un nombre'} escrito sin paréntesis. Vale el tipo con el que se declaró: ${codigo(escribirTipo(tipo))}.`
          : `${codigo(dado)} es un ${juicio.categoria} de tipo ${codigo(escribirTipo(juicio.tipo))}. ${CON_SU_SIGNO[juicio.categoria]}`,
      tras: [],
    },
    {
      id: 'variable',
      pieza: 'variable',
      tocadas: ['variable'],
      describir: `Escribir el tipo de ${codigo(nombre)}`,
      texto: `Con \`decltype(auto)\` no hay patrón que valga: ${codigo(nombre)} es de tipo ${codigo(escribirTipo(tipo))}, ${declarado !== null ? 'como se declaró' : juicio.categoria === 'prvalue' ? 'el de la expresión' : 'con el signo de su categoría puesto'}. Lo dice \`[dcl.type.auto.deduct]\` ¶4.`,
      tras: [expresion],
    },
  ];
}

const CON_SU_SIGNO = {
  lvalue: 'Los lvalues llevan un `&`.',
  xvalue: 'Los xvalues llevan un `&&`.',
  prvalue: 'Los prvalues no llevan nada.',
} as const;

/** Lo mismo se pregunta muchas veces seguidas: una por cada pieza que se mira. */
const guardados = new Map<string, Estudio>();
const GUARDADOS = 64;

export function estudioDe({ cabecera, linea }: Pick<Encajando, 'cabecera' | 'linea'>): Estudio {
  const clave = JSON.stringify([cabecera, linea]);
  const guardado = guardados.get(clave);
  if (guardado !== undefined) return guardado;
  const estudiada = estudiarLinea(cabecera, linea);
  const nuevo: Estudio = { linea: estudiada, hechos: hechosDeLaLinea(estudiada) };
  const [primera] = guardados.keys();
  if (guardados.size >= GUARDADOS && primera !== undefined) guardados.delete(primera);
  guardados.set(clave, nuevo);
  return nuevo;
}
