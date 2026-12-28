/**
 * Una tabla de Maglev que se llena por turnos. Cuando está llena falta uno, se vuelve a llenar desde el principio y se comparan las
 * dos. La lista de cada servidor puede salir de su nombre, como en Maglev, o del puesto que ocupa, que es dividir y quedarse con el
 * resto.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  aQuienLeToca,
  cambioDe,
  estaLlena,
  listaDe,
  losDeSuNombre,
  porSuPuesto,
  repartoNuevo,
  unTurno,
} from './tabla.ts';
import type { Cambio, Casillas, Reparto, Servidor, Vieja } from './tabla.ts';

export interface Configuracion {
  readonly casillas: Casillas;
  readonly servidores: number;
  readonly lista: 'nombre' | 'puesto';
  /** El que falta cuando la tabla se llena por primera vez, si no toca nadie. */
  readonly cae: string | null;
}
export interface Estado extends Configuracion {
  readonly vivos: readonly string[];
  readonly reparto: Reparto;
  /** La tabla que había antes de que faltara o volviera alguien. */
  readonly antes: Vieja | null;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'toca'; readonly quien: string };
export type Suceso =
  | { readonly tipo: 'turno'; readonly antes: Estado; readonly queda: Estado }
  | { readonly tipo: 'cae' | 'vuelve'; readonly quien: string; readonly queda: Estado }
  | { readonly tipo: 'el-ultimo' }
  | { readonly tipo: 'nada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

export const losDeTodos = ({ casillas, servidores }: Configuracion): readonly Servidor[] =>
  losDeSuNombre(casillas, servidores);
/** Los que están en pie, con la lista que lleva cada uno ahora. */
export function losQueJuegan(estado: Estado): readonly Servidor[] {
  const quedan = losDeTodos(estado).filter(({ id }) => estado.vivos.includes(id));
  return estado.lista === 'puesto' ? porSuPuesto(quedan) : quedan;
}
export const cuantasTiene = ({ reparto }: Estado, quien: string): number =>
  reparto.tabla.filter((suyo) => suyo === quien).length;
export const cambioEn = ({ antes, reparto, vivos }: Estado, casilla: number): Cambio | null =>
  antes === null ? null : cambioDe(antes, { tabla: reparto.tabla, vivos }, casilla);
export const cuantosCambios = (estado: Estado, cual: Cambio): number =>
  estado.reparto.tabla.filter((_, i) => cambioEn(estado, i) === cual).length;
/** No queda nada que hacer solo: está llena y ya ha faltado el que tenía que faltar, o no se puede seguir. */
export const haAcabado = ({ reparto, cae }: Estado): boolean =>
  reparto.atascado || (estaLlena(reparto) && cae === null);
/** El que acaba de jugar o, si no ha jugado nadie, el que va a hacerlo. */
export const elDelTurno = (estado: Estado): Servidor | undefined => {
  const juegan = losQueJuegan(estado);
  const { ultimo } = estado.reparto;
  return juegan.find(({ id }) => id === ultimo?.quien) ?? aQuienLeToca(estado.reparto, juegan);
};

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

const lista = (partes: readonly (string | number)[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;
/** «la 1, la 3 y la 5». */
const lasCasillas = (cuales: readonly number[]): string => lista(cuales.map((una) => `la ${una}`));
const nombreDe = (estado: Configuracion, id: string | null): string =>
  losDeTodos(estado).find((uno) => uno.id === id)?.nombre ?? '';
const lasQue = (cuantas: number): string => (cuantas === 1 ? 'la 1 casilla' : `las ${cuantas} casillas`);

/** Lo que mira uno en su turno, y con cuál se queda. */
function narrarTurno(estado: Estado): string {
  const { reparto } = estado;
  const { ultimo, tabla } = reparto;
  if (ultimo === null) return '';
  const quien = nombreDe(estado, ultimo.quien);
  const [suya = 0, ...cogidas] = [...ultimo.paradas].reverse();
  if (reparto.atascado) {
    const libres = tabla.flatMap((suyo, i) => (suyo === null ? [i] : []));
    return `Le toca a ${quien}. ${conMayuscula(lasCasillas(ultimo.paradas))} están cogidas, y desde la ${suya} su lista vuelve a la ${ultimo.paradas[0] ?? 0}. Daría vueltas siempre, con ${lasCasillas(libres)} libres.`;
  }
  const saltadas = cogidas.reverse();
  if (saltadas.length === 0)
    return `Le toca a ${quien}. En su lista va la ${suya}, está libre y se la queda.`;
  return saltadas.length === 1
    ? `Le toca a ${quien}. La ${saltadas[0] ?? 0} está cogida, y se queda la siguiente de su lista, la ${suya}.`
    : `Le toca a ${quien}. ${conMayuscula(lasCasillas(saltadas))} están cogidas, y se queda la siguiente de su lista, la ${suya}.`;
}
/** Lo que se ve al llenarse. */
function narrarFinal(estado: Estado): string {
  const { antes, vivos } = estado;
  if (antes === null) {
    const tienen = vivos.map((quien) => cuantasTiene(estado, quien));
    const [pocas, muchas] = [Math.min(...tienen), Math.max(...tienen)];
    if (pocas === muchas) return ` La tabla está llena, y cada uno tiene ${muchas}.`;
    const conMas = vivos.filter((quien) => cuantasTiene(estado, quien) === muchas);
    const [unico] = conMas;
    return conMas.length === 1 && unico !== undefined
      ? ` La tabla está llena. ${nombreDe(estado, unico)} tiene ${muchas} y los demás, ${pocas}.`
      : ` La tabla está llena. ${lista(conMas.map((quien) => nombreDe(estado, quien)))} tienen ${muchas}, y los demás, ${pocas}.`;
  }
  const [con, sin] = [cuantosCambios(estado, 'con-motivo'), cuantosCambios(estado, 'sin-motivo')];
  return sin === 0
    ? ` La tabla está llena, y solo han cambiado ${lasQue(con)} que tenían que cambiar.`
    : ` La tabla está llena. Además de ${lasQue(con)} que tenían que cambiar, ${sin === 1 ? 'ha cambiado otra' : `han cambiado otras ${sin}`} sin motivo.`;
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

/** Falta o vuelve uno, y la tabla se llena otra vez desde el principio. */
function tocar(estado: Estado, quien: string): Transicion<Estado, Suceso> {
  const { vivos, reparto, casillas } = estado;
  const cae = vivos.includes(quien);
  if (cae && vivos.length === 1) return { estado, sucesos: [{ tipo: 'el-ultimo' }] };
  const queda: Estado = {
    ...estado,
    cae: null,
    vivos: losDeTodos(estado)
      .map(({ id }) => id)
      .filter((id) => (id === quien ? !cae : vivos.includes(id))),
    // Si estaba a medio llenar, se sigue comparando con la última que se llenó.
    antes: estaLlena(reparto) ? { tabla: reparto.tabla, vivos } : estado.antes,
    reparto: repartoNuevo(casillas),
  };
  return { estado: queda, sucesos: [{ tipo: cae ? 'cae' : 'vuelve', quien, queda }] };
}
function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  if (accion.tipo === 'toca')
    return losDeTodos(estado).some(({ id }) => id === accion.quien) ? tocar(estado, accion.quien) : nada;
  if (haAcabado(estado)) return nada;
  if (estaLlena(estado.reparto)) return estado.cae === null ? nada : tocar(estado, estado.cae);
  const queda: Estado = { ...estado, reparto: unTurno(estado.reparto, losQueJuegan(estado)) };
  return { estado: queda, sucesos: [{ tipo: 'turno', antes: estado, queda }] };
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const enCuantas = (servidor: Servidor): string =>
  `empieza en la ${servidor.empieza} y salta de ${servidor.salta} en ${servidor.salta}`;

function examinarServidor(estado: Estado, servidor: Servidor): PiezaViva {
  const { id, nombre } = servidor;
  const suyo = losQueJuegan(estado).find((uno) => uno.id === id);
  return {
    id,
    padre: null,
    nombre: `El servidor ${nombre}`,
    valor: suyo === undefined ? 'no está' : `tiene ${cuantasTiene(estado, id)}`,
    explicacion:
      suyo === undefined
        ? 'La tabla se llena sin contar con él.'
        : `Su lista ${enCuantas(suyo)}. ${
            estado.lista === 'nombre'
              ? 'Los dos números salen de su nombre, y no cambian aunque falte otro.'
              : 'Los dos números salen de su puesto y de cuántos hay, así que cambian cuando falta otro.'
          }`,
    partes: [],
    relaciones: [],
  };
}
function examinarCasilla(estado: Estado, casilla: number): PiezaViva {
  const { reparto, antes } = estado;
  const [es, era] = [
    nombreDe(estado, reparto.tabla[casilla] ?? null),
    nombreDe(estado, antes?.tabla[casilla] ?? null),
  ];
  const cambio = cambioEn(estado, casilla);
  return {
    id: `casilla/${casilla}`,
    padre: 'tabla',
    nombre: `La casilla ${casilla}`,
    valor: es === '' ? 'libre' : `de ${es}`,
    explicacion:
      antes === null
        ? 'Un paquete cae en la casilla que dice el resto de dividir su número entre las que hay, y va al servidor que esté escrito.'
        : cambio === 'sin-motivo'
          ? `Antes era de ${era}, que sigue en pie. Una conexión que caiga aquí cambia de servidor sin motivo.`
          : `Antes era de ${era}.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const servidor = losDeTodos(estado).find((uno) => uno.id === id);
  if (servidor !== undefined) return examinarServidor(estado, servidor);
  const { reparto, casillas } = estado;
  if (id === 'tabla') {
    const puestas = reparto.tabla.filter((suyo) => suyo !== null).length;
    return {
      id,
      padre: null,
      nombre: 'La tabla',
      valor: puestas === casillas ? 'llena' : `${puestas} de ${casillas}`,
      explicacion: 'Cada máquina Maglev la llena por su cuenta, y a todas les sale la misma.',
      // Con la tabla llena ya no juega nadie.
      partes: [...(estaLlena(reparto) ? [] : ['lista']), ...reparto.tabla.map((_, i) => `casilla/${i}`)],
      relaciones: [],
    };
  }
  const suyo = elDelTurno(estado);
  if (id === 'lista' && suyo !== undefined && !estaLlena(reparto))
    return {
      id,
      padre: 'tabla',
      nombre: `La lista de ${suyo.nombre}`,
      valor: [...new Set(listaDe(suyo, casillas))].join(', '),
      explicacion: `Con dos números basta: ${enCuantas(suyo)}. ${
        new Set(listaDe(suyo, casillas)).size === casillas
          ? 'Así pasa por todas antes de repetir ninguna.'
          : 'Como los dos se pueden dividir entre 2, vuelve al principio sin haber pasado por todas.'
      }`,
      partes: [],
      relaciones: [],
    };
  const casilla = reparto.tabla.findIndex((_, i) => id === `casilla/${i}`);
  return casilla === -1 ? null : examinarCasilla(estado, casilla);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tabla-de-maglev',
  iniciar: (configuracion) => {
    const todos = losDeTodos(configuracion).map(({ id }) => id);
    const { casillas, servidores, lista: deDonde, cae } = configuracion;
    return {
      casillas,
      servidores,
      lista: deDonde,
      cae: cae !== null && todos.includes(cae) ? cae : null,
      vivos: todos,
      reparto: repartoNuevo(casillas),
      antes: null,
    };
  },
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'toca') {
      const quien = nombreDe(estado, accion.quien);
      if (quien === '') return 'Ese servidor no está en esta tabla';
      return `${quien} ${estado.vivos.includes(accion.quien) ? 'se cae' : 'vuelve'}`;
    }
    if (haAcabado(estado)) return estado.reparto.atascado ? 'No se puede seguir' : 'La tabla ya está llena';
    return estaLlena(estado.reparto)
      ? `${nombreDe(estado, estado.cae)} se cae`
      : `Le toca a ${aQuienLeToca(estado.reparto, losQueJuegan(estado))?.nombre ?? ''}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'turno':
        return {
          texto: `${narrarTurno(suceso.queda)}${estaLlena(suceso.queda.reparto) ? narrarFinal(suceso.queda) : ''}`,
          categoria: 'ilustracion',
        };
      case 'cae':
        return {
          texto: `${nombreDe(suceso.queda, suceso.quien)} se cae. La tabla se llena otra vez sin él, y la de antes se queda dentro.${suceso.queda.lista === 'puesto' ? ' Los demás se corren un puesto y ahora son menos, así que todas las listas cambian.' : ''}`,
          categoria: 'ilustracion',
        };
      case 'vuelve':
        return {
          texto: `${nombreDe(suceso.queda, suceso.quien)} vuelve, y la tabla se llena otra vez.`,
          categoria: 'ilustracion',
        };
      case 'el-ultimo':
        return { texto: 'Es el único que queda. Sin él no hay a quién mandar nada.' };
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: (estado) => ['tabla', ...losDeTodos(estado).map(({ id }) => id)],
  examinar,
  invariantes: [
    {
      nombre: 'cada casilla es de uno que está en pie',
      seCumple: ({ reparto, vivos }) => reparto.tabla.every((suyo) => suyo === null || vivos.includes(suyo)),
    },
    {
      nombre: 'del que más tiene al que menos hay una de diferencia',
      seCumple: (estado) => {
        const tienen = estado.vivos.map((quien) => cuantasTiene(estado, quien));
        return Math.max(...tienen) - Math.min(...tienen) <= 1;
      },
    },
    {
      nombre: 'nadie se salta una casilla libre de su lista',
      seCumple: (estado) =>
        losQueJuegan(estado).every((quien) =>
          listaDe(quien, estado.casillas)
            .slice(0, estado.reparto.miradas[quien.id] ?? 0)
            .every((casilla) => estado.reparto.tabla[casilla] !== null),
        ),
    },
    {
      nombre: 'la tabla de antes estaba llena',
      seCumple: ({ antes }) => antes === null || estaLlena(antes),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** Cuántos pasos dura una historia que no toca nadie. */
function cuantoDura(configuracion: Configuracion): number {
  let [estado, pasos] = [motor.iniciar(configuracion), 0];
  while (!haAcabado(estado)) {
    ({ estado } = reducir(estado, { tipo: 'sigue' }));
    pasos += 1;
  }
  return pasos;
}
const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const pasos = cuantoDura(datos.configuracion);
  return { ...datos, horizonte: pasos, fotogramas: [Math.ceil(pasos / 4), Math.ceil(pasos * 0.7), pasos] };
};

const TRECE: Configuracion = { casillas: 13, servidores: 4, lista: 'nombre', cae: 's0' };
/** La misma pregunta sirve para las dos maneras de hacer las listas. */
const cuantasSinMotivo: NonNullable<Escenario<Configuracion, Estado, Accion>['prediccion']> = {
  pregunta: '¿Cuántas casillas de los demás cambiarán de servidor cuando se caiga s0?',
  opciones: ['Ninguna', 'Alguna', 'Más de la mitad'],
  segun: 'esta-historia',
  correcta: ([{ estado }]) => {
    const [igual, sin] = [cuantosCambios(estado, 'igual'), cuantosCambios(estado, 'sin-motivo')];
    return sin === 0 ? 0 : sin > igual ? 2 : 1;
  },
  explicacion: ([{ estado }]) => {
    const [igual, sin] = [cuantosCambios(estado, 'igual'), cuantosCambios(estado, 'sin-motivo')];
    const cuantas = `Cambian ${sin} de ${igual + sin}.`;
    return estado.lista === 'nombre'
      ? `${cuantas} Las listas son las mismas, y casi todos se quedan con las que tenían. Como falta uno, los turnos van de otra manera${sin === 0 ? ', y esta vez no ha cambiado ninguna sin motivo' : ', y alguna acaba en otras manos'}.`
      : `${cuantas} El puesto de cada uno y cuántos hay salen en su lista. En cuanto falta uno, todas son otras.`;
  },
};

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'por-turnos',
    titulo: 'Por turnos, cada uno con su lista',
    invitacion:
      'Las líneas del centro son la lista de quien juega: por dónde empieza y de cuántas en cuántas salta. Cuando esté llena, prueba a tumbar a otro.',
    configuracion: TRECE,
    prediccion: cuantasSinMotivo,
  }),
  escena({
    id: 'con-el-resto',
    titulo: 'Con el resto de dividir',
    invitacion: 'La misma tabla, y ahora cada uno empieza en su puesto y salta tantas como servidores hay.',
    configuracion: { ...TRECE, lista: 'puesto' },
    prediccion: cuantasSinMotivo,
  }),
  escena({
    id: 'siete-casillas',
    titulo: 'La tabla del artículo',
    invitacion: 'Tres servidores y siete casillas. Cuando esté llena, quita uno.',
    configuracion: { casillas: 7, servidores: 3, lista: 'nombre', cae: null },
  }),
  escena({
    id: 'ocho-casillas',
    titulo: 'Con ocho casillas, que no es primo',
    invitacion: 'B0 empieza en la 1 y salta de dos en dos. Fíjate en sus líneas.',
    configuracion: { casillas: 8, servidores: 2, lista: 'nombre', cae: null },
  }),
];

export const mesaDeMaglev: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tabla-de-maglev',
    titulo: 'Quién se queda con cada casilla',
    resumen: 'Unos servidores se reparten una tabla por turnos, y luego falta uno.',
    representa: [
      'La función que llena la tabla en el capítulo, turno a turno.',
      'Los dos números de cada servidor, sacados de su nombre como en el programa. En la de siete casillas son los del artículo.',
      'Lo que cambia al llenarla otra vez sin uno, separado en lo que tenía que cambiar y lo que no.',
    ],
    omite: [
      'El tamaño. Google usa tablas de 65 537 casillas, con más de cien para cada servidor, y ahí la proporción de las que cambian sin motivo es mucho menor.',
      'Las conexiones que ya están apuntadas, que siguen yendo a su servidor aunque la tabla cambie.',
      'Los pesos, para que una máquina que puede con el doble juegue el doble de turnos.',
    ],
    fuentes: [
      { recurso: '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi', lugar: '§3.4, pp. 6 y 7' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeMaglev);
