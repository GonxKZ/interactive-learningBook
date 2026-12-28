/** Una regla sobre una función de L. Se prueba con casos al azar y, si alguno no la cumple, se encoge. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { casoAlAzar, comprobar, masPequenos, tamanoDe, veredictos } from './propiedad.ts';
import type { Caso, Generador, Veredicto } from './propiedad.ts';

export interface Configuracion {
  /** La función que se prueba y la regla, que se llama `propiedad` y devuelve un `Bool`. */
  readonly funcion: string;
  readonly regla: string;
  /** Lo que pide la regla, con palabras. */
  readonly dicho: string;
  /** Cómo se llaman los números de cada caso. */
  readonly nombres: readonly [string] | readonly [string, string];
  readonly generador: Generador;
  readonly semilla: number;
  /** Cuántos casos se prueban en cada paso, y cuántos en total si ninguno falla. */
  readonly lote: number;
  readonly tope: number;
}

export interface Hallazgo {
  readonly caso: Caso;
  readonly veredicto: Veredicto;
}

export interface Estado extends Configuracion {
  /** De dónde salen los números siguientes. */
  readonly azar: number;
  readonly probados: number;
  readonly ultimo: Hallazgo | null;
  /** El primer caso que no cumplió la regla, y el más pequeño que se ha encontrado desde entonces. */
  readonly primero: Hallazgo | null;
  readonly menor: Hallazgo | null;
  /** Los que no la cumplían, del primero al menor, y los que ha propuesto el lector. */
  readonly camino: readonly Caso[];
  readonly propuestos: readonly Hallazgo[];
  readonly intentos: number;
  readonly acabado: boolean;
}

export type Accion = { readonly tipo: 'prueba' } | { readonly tipo: 'propone'; readonly caso: Caso };

export type Suceso = (
  | { readonly tipo: 'cumplen'; readonly cuantos: number; readonly probados: number }
  | {
      readonly tipo: 'encuentra';
      readonly escrito: string;
      readonly veredicto: Veredicto;
      readonly van: number;
    }
  | {
      readonly tipo: 'encoge';
      readonly escrito: string;
      readonly veredicto: Veredicto;
      readonly despues: number;
    }
  | { readonly tipo: 'minimo'; readonly escrito: string; readonly intentos: number }
  | { readonly tipo: 'se-rinde'; readonly probados: number }
  | { readonly tipo: 'propuesto'; readonly escrito: string; readonly veredicto: Veredicto }
  | { readonly tipo: 'no-es-un-caso' }
  | { readonly tipo: 'nada-que-probar' }
) & { readonly piezas: readonly IdPieza[] };

const DICHO: Readonly<Record<Veredicto, string>> = {
  cumple: 'la cumple',
  'no-cumple': 'no la cumple',
  desbordamiento: 'se desborda',
  'division-por-cero': 'divide por cero',
  'conversion-invalida': 'hace una conversión que no se puede',
  'presupuesto-agotado': 'no acaba',
  'pila-agotada': 'abre demasiadas llamadas',
  'id-cambiado': 'cambia un `id`',
};

/** Los casos que han salido al azar, en orden. No hay que guardarlos: con la misma semilla salen los mismos. */
export function sorteados({ generador, semilla, azar, nombres, tope }: Estado): readonly Caso[] {
  const casos: Caso[] = [];
  let sigue = semilla;
  while (sigue !== azar && casos.length < tope) {
    const [caso, despues] = casoAlAzar(generador, sigue, nombres.length);
    casos.push(caso);
    sigue = despues;
  }
  return casos;
}

const fuenteDe = ({ funcion, regla }: Pick<Configuracion, 'funcion' | 'regla'>): string =>
  `${funcion}\n${regla}`;
const escribir = (nombres: readonly string[], caso: Caso): string =>
  nombres.map((nombre, lugar) => `${nombre} = ${caso[lugar] ?? ''}`).join(', ');

const RAICES = ['funcion', 'regla', 'generador', 'casos', 'fallo'] as const;

function piezaDelFallo(estado: Estado, id: IdPieza): PiezaViva | null {
  const { menor, primero, nombres, intentos, acabado } = estado;
  const base = { id, padre: 'fallo', partes: [], relaciones: [] };
  if (id === 'fallo')
    return {
      ...base,
      padre: null,
      nombre: 'El caso que no la cumple',
      valor: menor === null ? 'ninguno' : escribir(nombres, menor.caso),
      explicacion:
        menor === null
          ? 'Todavía no ha salido ninguno. Eso no quiere decir que no lo haya.'
          : acabado
            ? 'No se ha encontrado ninguno más pequeño.'
            : 'Se prueba con otros más cerca del cero, por si alguno tampoco la cumple.',
      partes:
        menor === null
          ? []
          : [...nombres.map((nombre): IdPieza => `fallo/${nombre}`), 'fallo/primero', 'fallo/intentos'],
    };
  if (menor === null || primero === null) return null;
  if (id === 'fallo/primero')
    return {
      ...base,
      nombre: 'El que salió al azar',
      valor: escribir(nombres, primero.caso),
      explicacion: `Con él, la función ${DICHO[primero.veredicto]}. Desde ahí se empezó a encoger.`,
    };
  if (id === 'fallo/intentos')
    return {
      ...base,
      nombre: 'Intentos de encogerlo',
      valor: String(intentos),
      explicacion: 'Cada uno es ejecutar la función con un caso más pequeño.',
    };
  const lugar = nombres.findIndex((nombre) => id === `fallo/${nombre}`);
  const [nombre, valor] = [nombres[lugar], menor.caso[lugar]];
  if (nombre === undefined || valor === undefined) return null;
  return {
    ...base,
    nombre: `El número \`${nombre}\``,
    valor,
    explicacion:
      valor === primero.caso[lugar]
        ? 'No ha cambiado desde que salió al azar.'
        : `Empezó siendo ${primero.caso[lugar] ?? ''}.`,
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { generador, probados, ultimo, nombres, dicho, lote, tope } = estado;
  const base = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'funcion':
      return {
        ...base,
        nombre: 'La función',
        valor: `\`${estado.funcion.split('\n')[0]?.replace(/ \{$/u, '') ?? ''}\``,
        explicacion: 'Está escrita en L, y se ejecuta con cada caso.',
      };
    case 'regla':
      return {
        ...base,
        nombre: 'La regla',
        valor: dicho,
        explicacion: 'También es una función de L. Recibe el caso y dice si se cumple.',
        relaciones: [
          { tipo: 'controla', hacia: 'fallo', explicacion: 'Un caso falla cuando la regla dice que no.' },
          { tipo: 'necesita', hacia: 'funcion', explicacion: 'La llama con los números del caso.' },
        ],
      };
    case 'generador':
      return {
        ...base,
        nombre: 'De dónde salen los casos',
        valor: generador === 'parejo' ? 'de todos por igual' : 'de los bordes y de todos los tamaños',
        explicacion:
          generador === 'parejo'
            ? 'Cualquier número de 64 bits tiene las mismas posibilidades. Casi todos son enormes.'
            : 'La mitad de las veces sale un número de los bordes. La otra mitad, uno cualquiera, tan a menudo pequeño como grande.',
        relaciones: [{ tipo: 'alimenta', hacia: 'casos', explicacion: 'Inventa los números de cada uno.' }],
      };
    case 'casos':
      return {
        ...base,
        nombre: 'Casos probados',
        valor: String(probados),
        explicacion:
          ultimo === null
            ? `Se prueban de ${lote} en ${lote}, hasta que uno falla o se llega a ${tope}.`
            : `El último ha sido ${escribir(nombres, ultimo.caso)}. Con él, la función ${DICHO[ultimo.veredicto]}.`,
      };
    default:
      return piezaDelFallo(estado, id);
  }
}

const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return RAICES.flatMap(con);
};
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

/** Prueba un lote de casos y se para en el primero que no cumple la regla. */
function buscar(antes: Estado): Transicion<Estado, Suceso> {
  const fuente = fuenteDe(antes);
  const cuantos = Math.min(antes.lote, antes.tope - antes.probados);
  let { azar, ultimo, probados } = antes;
  for (let i = 0; i < cuantos; i += 1) {
    const [caso, sigue] = casoAlAzar(antes.generador, azar, antes.nombres.length);
    const veredicto = comprobar(fuente, caso);
    azar = sigue;
    ultimo = { caso, veredicto };
    probados += 1;
    if (veredicto !== 'cumple') {
      const encontrado = { primero: ultimo, menor: ultimo, camino: [caso] };
      const estado: Estado = { ...antes, azar, ultimo, probados, ...encontrado };
      return {
        estado,
        sucesos: [
          {
            tipo: 'encuentra',
            escrito: escribir(antes.nombres, caso),
            veredicto,
            van: probados,
            piezas: cambiadas(antes, estado),
          },
        ],
      };
    }
  }
  const acabado = probados >= antes.tope;
  const estado: Estado = { ...antes, azar, ultimo, probados, acabado };
  const sucesos: Suceso[] = [{ tipo: 'cumplen', cuantos, probados, piezas: cambiadas(antes, estado) }];
  if (acabado) sucesos.push({ tipo: 'se-rinde', probados, piezas: ['casos'] });
  return { estado, sucesos };
}

/** Prueba casos más pequeños hasta dar con uno que tampoco cumpla la regla. Si no hay ninguno, se acaba. */
function encoger(antes: Estado, menor: Hallazgo): Transicion<Estado, Suceso> {
  const candidatos = masPequenos(menor.caso);
  for (const [lugar, caso] of candidatos.entries()) {
    const veredicto = comprobar(fuenteDe(antes), caso);
    if (veredicto !== 'cumple') {
      const intentos = antes.intentos + lugar + 1;
      const estado: Estado = {
        ...antes,
        menor: { caso, veredicto },
        camino: [...antes.camino, caso],
        intentos,
      };
      const escrito = escribir(antes.nombres, caso);
      const piezas = cambiadas(antes, estado);
      return { estado, sucesos: [{ tipo: 'encoge', escrito, veredicto, despues: lugar, piezas }] };
    }
  }
  const intentos = antes.intentos + candidatos.length;
  const estado: Estado = { ...antes, intentos, acabado: true };
  const piezas: readonly IdPieza[] = ['fallo', ...cambiadas(antes, estado)];
  const escrito = escribir(antes.nombres, menor.caso);
  return { estado, sucesos: [{ tipo: 'minimo', escrito, intentos, piezas }] };
}

const esEnt = (texto: string): boolean => {
  if (!/^-?[0-9]{1,19}$/u.test(texto)) return false;
  return BigInt.asIntN(64, BigInt(texto)) === BigInt(texto);
};
const vale = ({ nombres }: Estado, caso: Caso): boolean =>
  caso.length === nombres.length && caso.every((texto) => esEnt(texto));

function proponer(antes: Estado, propuesto: Caso): Transicion<Estado, Suceso> {
  if (!vale(antes, propuesto))
    return { estado: antes, sucesos: [{ tipo: 'no-es-un-caso', piezas: ['casos'] }] };
  const caso = propuesto.map((texto) => BigInt(texto).toString());
  const veredicto = comprobar(fuenteDe(antes), caso);
  const suyo = { caso, veredicto };
  // Un caso propuesto que falla sirve de punto de partida si es el primero, o si es más pequeño que el que había.
  const mejora =
    veredicto !== 'cumple' && (antes.menor === null || tamanoDe(caso) < tamanoDe(antes.menor.caso));
  const estado: Estado = {
    ...antes,
    ultimo: suyo,
    propuestos: [...antes.propuestos, suyo],
    probados: antes.probados + 1,
    ...(mejora
      ? {
          primero: antes.primero ?? suyo,
          menor: suyo,
          camino: [...antes.camino, caso],
          acabado: false,
        }
      : {}),
  };
  const piezas = cambiadas(antes, estado);
  return {
    estado,
    sucesos: [{ tipo: 'propuesto', escrito: escribir(antes.nombres, caso), veredicto, piezas }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'propone') return proponer(estado, accion.caso);
  if (estado.acabado) return { estado, sucesos: [{ tipo: 'nada-que-probar', piezas: ['casos'] }] };
  return estado.menor === null ? buscar(estado) : encoger(estado, estado.menor);
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'propone')
    return vale(estado, accion.caso)
      ? `Prueba con ${escribir(estado.nombres, accion.caso)}`
      : 'Eso no es un caso';
  if (estado.acabado) return 'No hay nada más que probar';
  if (estado.menor === null)
    return `Prueba ${Math.min(estado.lote, estado.tope - estado.probados)} casos más`;
  return 'Busca otro más pequeño que tampoco la cumpla';
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'cumplen':
      return `Otros ${suceso.cuantos} casos, y todos cumplen la regla. Van ${suceso.probados}.`;
    case 'encuentra':
      return `El caso ${suceso.van} no vale. Con ${suceso.escrito}, la función ${DICHO[suceso.veredicto]}.`;
    case 'encoge':
      return `Con ${suceso.escrito}, la función ${DICHO[suceso.veredicto]}. ${
        suceso.despues === 0
          ? 'Es el primero que se prueba'
          : suceso.despues === 1
            ? 'Antes se ha probado otro, y ese sí la cumplía'
            : `Antes se han probado otros ${suceso.despues}, y esos sí la cumplían`
      }.`;
    case 'minimo':
      return `Se han probado todos los más pequeños que ${suceso.escrito}, y ninguno falla. Han hecho falta ${suceso.intentos} intentos.`;
    case 'se-rinde':
      return `Se han probado ${suceso.probados} casos y no ha fallado ninguno. Puede haber uno que no haya salido.`;
    case 'propuesto':
      return `Con ${suceso.escrito}, la función ${DICHO[suceso.veredicto]}.`;
    case 'no-es-un-caso':
      return 'Eso no es un caso. Hace falta un entero de 64 bits por cada número que pide la regla.';
    case 'nada-que-probar':
      return 'Ya no queda nada que probar por este camino. Puedes proponer tú un caso.';
  }
}

const falla = (estado: Estado, { caso, veredicto }: Hallazgo): boolean =>
  veredicto !== 'cumple' && comprobar(fuenteDe(estado), caso) === veredicto;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-propiedades-de-l',
  iniciar: (configuracion) => ({
    ...configuracion,
    azar: configuracion.semilla,
    probados: 0,
    ultimo: null,
    primero: null,
    menor: null,
    camino: [],
    propuestos: [],
    intentos: 0,
    acabado: configuracion.tope < 1,
  }),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'prueba' }),
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'el caso que se enseña no cumple la regla',
      seCumple: (estado) => estado.menor === null || falla(estado, estado.menor),
    },
    {
      nombre: 'el camino va del primer caso al menor, y cada uno es más pequeño que el anterior',
      seCumple: ({ camino, primero, menor }) =>
        camino.at(0)?.join() === primero?.caso.join() &&
        camino.at(-1)?.join() === menor?.caso.join() &&
        camino.every((caso, lugar) => {
          const antes = camino[lugar - 1];
          return antes === undefined || tamanoDe(caso) < tamanoDe(antes);
        }),
    },
    {
      nombre: 'el intérprete y la máquina virtual dicen lo mismo del último caso',
      seCumple: (estado) =>
        estado.ultimo === null ||
        veredictos(fuenteDe(estado), estado.ultimo.caso).every((dice) => dice === estado.ultimo?.veredicto),
    },
    {
      nombre: 'al acabar de encoger, ninguno de los más pequeños falla',
      seCumple: (estado) =>
        !estado.acabado ||
        estado.menor === null ||
        masPequenos(estado.menor.caso).every((caso) => comprobar(fuenteDe(estado), caso) === 'cumple'),
    },
  ],
};
