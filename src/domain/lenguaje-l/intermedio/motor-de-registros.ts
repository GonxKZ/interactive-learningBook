/** El reparto de registros por coloreado o por barrido lineal (`ins-asignador-de-registros`). */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Invariante, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { codigo, type ErrorDeL } from '../errores.ts';
import { motorDeGuion, numeroDe, pieza, type MotorDeGuion } from '../guion.ts';
import { examinarError, idsDeErrores } from '../piezas-de-error.ts';
import { nombreDeRegistro, usaSusRegistros, type FuncionIr } from './ir.ts';
import { enSsa, optimizar, type NombreDePase } from './pases.ts';
import { elegirFuncion, examinarIr, idDeBloque, type ConfiguracionDeIr } from './piezas-de-ir.ts';
import {
  conFisicos,
  derramesDe,
  repartir,
  sePisan,
  type OpcionesDeReparto,
  type SucesoDeReparto,
  type Tramo,
} from './registros.ts';
import { quitarPhis } from './sin-ssa.ts';

export interface ConfiguracionDeRegistros extends ConfiguracionDeIr {
  readonly metodo: OpcionesDeReparto['metodo'];
  /** Cuántos registros tiene la máquina. Con menos de 3 no se puede hacer ni una suma. */
  readonly registros: number;
  /** Los pases que se aplican antes de repartir. */
  readonly pases?: readonly NombreDePase[];
}

export type SucesoDeAsignacion = { readonly anuncio: string; readonly relato: string } & (
  | SucesoDeReparto
  /** Cada registro virtual tiene ya el suyo. */
  | { readonly tipo: 'acaba'; readonly funcion: FuncionIr; readonly cargas: number; readonly guardas: number }
);

export interface VistaDeRegistros {
  readonly configuracion: ConfiguracionDeRegistros;
  /** La función de esta ronda, todavía con registros virtuales. */
  readonly funcion: FuncionIr | null;
  /** La función con los registros de la máquina, cuando ya se ha acabado. */
  readonly final: FuncionIr | null;
  readonly ronda: number;
  readonly aristas: readonly (readonly [number, number])[];
  /** En el orden en que se han apartado. Se colorean al revés. */
  readonly apartados: readonly { readonly registro: number; readonly arriesgado: boolean }[];
  readonly fundidos: readonly { readonly uno: number; readonly otro: number }[];
  readonly intervalos: readonly { readonly registro: number; readonly tramos: readonly Tramo[] }[];
  readonly asignados: readonly { readonly registro: number; readonly fisico: number }[];
  /** De todas las rondas: el nombre de lo que vive en cada hueco de la pila. */
  readonly huecos: readonly string[];
  readonly cargas: number;
  readonly guardas: number;
  readonly errores: readonly ErrorDeL[];
}

const fisicoDe = (numero: number): string => codigo(`r${numero}`);

function decirSuceso(
  suceso: SucesoDeReparto,
  funcion: FuncionIr,
  registros: number,
): { readonly anuncio: string; readonly relato: string } {
  const nombre = (registro: number): string => codigo(nombreDeRegistro(funcion, registro));
  switch (suceso.tipo) {
    case 'ronda':
      return {
        anuncio: suceso.ronda === 1 ? 'Empezar el reparto' : 'Volver a empezar con los derrames puestos',
        relato:
          suceso.ronda === 1
            ? `Hay ${registros} registros para repartir.`
            : 'Las cargas y las guardas nuevas también necesitan registros, así que se reparte otra vez desde el principio.',
      };
    case 'interfieren':
      return {
        anuncio: `Unir ${nombre(suceso.uno)} y ${nombre(suceso.otro)}`,
        relato: `${nombre(suceso.uno)} y ${nombre(suceso.otro)} están vivos a la vez, así que no pueden compartir registro.`,
      };
    case 'aparta':
      return {
        anuncio: `Apartar ${nombre(suceso.registro)}`,
        relato: `${nombre(suceso.registro)} tiene ${suceso.vecinos === 1 ? '1 vecino' : `${suceso.vecinos} vecinos`} y hay ${registros} registros. Siempre le quedará uno libre, así que se deja para el final.`,
      };
    case 'funde':
      return {
        anuncio: `Fundir ${nombre(suceso.uno)} y ${nombre(suceso.otro)}`,
        relato: `Una copia une ${nombre(suceso.uno)} y ${nombre(suceso.otro)}, y pueden ir en el mismo registro. La copia desaparece.`,
      };
    case 'renuncia':
      return {
        anuncio: `Dejar las copias de ${nombre(suceso.registro)}`,
        relato: `Fundir ${nombre(suceso.registro)} con otro podría dejar el grafo sin colores para todos. Sus copias se quedan.`,
      };
    case 'arriesga':
      return {
        anuncio: `Apartar ${nombre(suceso.registro)} sin garantías`,
        relato: `Todos los que quedan tienen ${registros} vecinos o más. Aparta ${nombre(suceso.registro)}: es el que menos cuesta tener en la pila por cada vecino al que deja sitio. Si al final cabe, tendrá su registro.`,
      };
    case 'intervalo':
      return {
        anuncio: `Mirar cuándo vive ${nombre(suceso.registro)}`,
        relato: `${nombre(suceso.registro)} vive ${suceso.tramos.map(({ desde, hasta }) => `de ${desde} a ${hasta}`).join(' y ')}.`,
      };
    case 'asigna':
      return {
        anuncio: `Dar registro a ${nombre(suceso.registro)}`,
        relato: `${nombre(suceso.registro)} va en ${fisicoDe(suceso.fisico)}, que está libre mientras vive.`,
      };
    case 'echa':
      return {
        anuncio: `Quitarle el registro a ${nombre(suceso.registro)}`,
        relato: `No queda ninguno libre. ${
          suceso.obligado
            ? `${nombre(suceso.por)} es de una carga o de una guarda y no puede ir en la pila`
            : `${nombre(suceso.registro)} vive hasta más tarde que ${nombre(suceso.por)}`
        }, así que ${nombre(suceso.registro)} le deja ${fisicoDe(suceso.fisico)} y se va a la pila.`,
      };
    case 'derrama':
      return {
        anuncio: `Mandar ${nombre(suceso.registro)} a la pila`,
        relato: `No hay registro para ${nombre(suceso.registro)}. Vivirá en el hueco ${suceso.hueco} de la pila, y habrá que cargarlo y guardarlo cada vez.`,
      };
  }
}

/** Reparte y deja contado cada suceso con los nombres de la función de su ronda. */
function contarReparto(
  funcion: FuncionIr,
  { metodo, registros }: ConfiguracionDeRegistros,
): readonly SucesoDeAsignacion[] {
  const guion: SucesoDeAsignacion[] = [];
  let actual = funcion;
  const reparto = repartir(funcion, { metodo, registros }, (suceso) => {
    if (suceso.tipo === 'ronda') ({ funcion: actual } = suceso);
    guion.push({ ...suceso, ...decirSuceso(suceso, actual, registros) });
  });
  const { cargas, guardas } = derramesDe(reparto.funcion);
  const cuantos =
    cargas + guardas === 0
      ? 'No ha hecho falta usar la pila.'
      : `Se han añadido ${cargas === 1 ? '1 carga' : `${cargas} cargas`} y ${guardas === 1 ? '1 guarda' : `${guardas} guardas`}.`;
  guion.push({
    tipo: 'acaba',
    funcion: conFisicos(reparto),
    cargas,
    guardas,
    anuncio: 'Escribir la función con los registros de la máquina',
    relato: `Todos tienen ya su registro. ${cuantos}`,
  });
  return guion;
}

function aplicar(vista: VistaDeRegistros, suceso: SucesoDeAsignacion): VistaDeRegistros {
  const { aristas, apartados, fundidos, intervalos, asignados, huecos, funcion } = vista;
  switch (suceso.tipo) {
    case 'ronda': {
      const vacias = { aristas: [], apartados: [], fundidos: [], intervalos: [], asignados: [] };
      return { ...vista, ...vacias, ronda: suceso.ronda, funcion: suceso.funcion };
    }
    case 'interfieren':
      return { ...vista, aristas: [...aristas, [suceso.uno, suceso.otro]] };
    case 'aparta':
    case 'arriesga': {
      const apartado = { registro: suceso.registro, arriesgado: suceso.tipo === 'arriesga' };
      return { ...vista, apartados: [...apartados, apartado] };
    }
    case 'funde':
      return { ...vista, fundidos: [...fundidos, { uno: suceso.uno, otro: suceso.otro }] };
    case 'renuncia':
      return vista;
    case 'intervalo': {
      const { registro, tramos } = suceso;
      return { ...vista, intervalos: [...intervalos, { registro, tramos }] };
    }
    case 'asigna': {
      const { registro, fisico } = suceso;
      return { ...vista, asignados: [...asignados, { registro, fisico }] };
    }
    case 'echa':
      return { ...vista, asignados: asignados.filter(({ registro }) => registro !== suceso.registro) };
    case 'derrama': {
      const nombre = funcion === null ? '' : nombreDeRegistro(funcion, suceso.registro);
      return { ...vista, huecos: [...huecos, nombre] };
    }
    case 'acaba': {
      const { cargas, guardas } = suceso;
      return { ...vista, final: suceso.funcion, cargas, guardas };
    }
  }
}

const idDeVirtual = (registro: number): IdPieza => `virtual-${registro}`;

/** Los registros que aparecen en la función, sin los que ya no usa nadie. */
function virtualesDe({ bloques, parametros }: FuncionIr): readonly number[] {
  const destinos = bloques.flatMap(({ instrucciones }) =>
    instrucciones.flatMap(({ destino }) => (destino === null ? [] : [destino])),
  );
  return Array.from(new Set([...parametros, ...destinos])).sort((a, b) => a - b);
}

function examinarVirtual(vista: VistaDeRegistros, funcion: FuncionIr, registro: number): PiezaViva {
  const { aristas, apartados, fundidos, intervalos, asignados } = vista;
  const vecinos = aristas.flatMap(([uno, otro]) =>
    uno === registro ? [otro] : otro === registro ? [uno] : [],
  );
  const raiz = (actual: number): number => {
    const fundido = fundidos.find(({ otro }) => otro === actual);
    return fundido === undefined ? actual : raiz(fundido.uno);
  };
  const conQuien = raiz(registro);
  const suyo = asignados.find((uno) => uno.registro === conQuien);
  const lugar = apartados.findIndex((uno) => uno.registro === conQuien);
  const intervalo = intervalos.find((uno) => uno.registro === registro);
  const partes = [
    ...(conQuien === registro
      ? []
      : [`Se ha fundido con ${codigo(nombreDeRegistro(funcion, conQuien))} y van juntos.`]),
    ...(suyo !== undefined
      ? [`Va en ${fisicoDe(suyo.fisico)}.`]
      : lugar === -1
        ? ['Todavía no tiene registro.']
        : ['Está apartado y espera a que le toque.']),
    ...(intervalo === undefined
      ? []
      : [`Vive ${intervalo.tramos.map(({ desde, hasta }) => `de ${desde} a ${hasta}`).join(' y ')}.`]),
  ];
  return pieza({
    id: idDeVirtual(registro),
    nombre: `Registro virtual ${codigo(nombreDeRegistro(funcion, registro))}`,
    valor: suyo === undefined ? 'sin registro' : fisicoDe(suyo.fisico),
    explicacion: partes.join(' '),
    cifras: [{ nombre: 'vecinos', valor: String(vecinos.length), categoria: 'implementacion' }],
    relaciones: vecinos.map((vecino): RelacionViva => ({
      tipo: 'compite',
      hacia: idDeVirtual(vecino),
      explicacion: 'Están vivos a la vez y no pueden compartir registro.',
    })),
  });
}

function examinar(vista: VistaDeRegistros, id: IdPieza): PiezaViva | null {
  const { configuracion, funcion, final, huecos, errores } = vista;
  const { elegida } = elegirFuncion(configuracion);
  if (elegida === null || funcion === null) return examinarError(errores, id);
  const deVirtual = numeroDe(id, 'virtual');
  if (deVirtual !== null)
    return virtualesDe(funcion).includes(deVirtual) ? examinarVirtual(vista, funcion, deVirtual) : null;
  const deHueco = numeroDe(id, 'hueco');
  const hueco = deHueco === null ? undefined : huecos[deHueco];
  if (deHueco !== null && hueco !== undefined) {
    return pieza({
      id,
      nombre: `Hueco ${deHueco} de la pila`,
      valor: codigo(hueco),
      explicacion: 'Aquí vive un valor que se ha quedado sin registro. Cuesta un acceso a memoria cada vez.',
    });
  }
  return examinarIr(elegida, final ?? funcion, id);
}

const INVARIANTES: readonly Invariante<VistaDeRegistros>[] = [
  {
    nombre: 'dos registros que interfieren nunca van en el mismo',
    seCumple: ({ aristas, asignados }) => {
      const suyos = new Map(asignados.map(({ registro, fisico }) => [registro, fisico]));
      return aristas.every(([uno, otro]) => {
        const fisico = suyos.get(uno);
        return fisico === undefined || fisico !== suyos.get(otro);
      });
    },
  },
  {
    nombre: 'dos registros que viven a la vez nunca van en el mismo',
    seCumple: ({ intervalos, asignados }) => {
      const suyos = new Map(asignados.map(({ registro, fisico }) => [registro, fisico]));
      return intervalos.every((uno, lugar) => {
        const fisico = suyos.get(uno.registro);
        const otros = intervalos.slice(lugar + 1).filter(({ registro }) => suyos.get(registro) === fisico);
        return fisico === undefined || !otros.some(({ tramos }) => sePisan(uno.tramos, tramos));
      });
    },
  },
  {
    nombre: 'solo se reparten los registros que tiene la máquina',
    seCumple: ({ asignados, configuracion: { registros } }) =>
      asignados.every(({ fisico }) => fisico >= 0 && fisico < registros),
  },
  {
    nombre: 'las instrucciones solo usan registros de su función',
    seCumple: ({ funcion, final }) => [funcion, final].every((una) => una === null || usaSusRegistros(una)),
  },
];

export const motorDeRegistros: MotorDeGuion<ConfiguracionDeRegistros, VistaDeRegistros, SucesoDeAsignacion> =
  motorDeGuion({
    id: 'ins-asignador-de-registros',
    preparar: (configuracion) => {
      const { errores, elegida } = elegirFuncion(configuracion);
      const vacia = { aristas: [], apartados: [], fundidos: [], intervalos: [], asignados: [], huecos: [] };
      const vista = { ...vacia, configuracion, final: null, ronda: 0, cargas: 0, guardas: 0, errores };
      if (elegida === null) return { guion: [], vista: { ...vista, funcion: null } };
      const { programa, funcion } = elegida;
      const { pases = [] } = configuracion;
      const optimizada = optimizar(enSsa(programa), pases).funciones.get(funcion.nodo) ?? funcion;
      const sinPhis = quitarPhis(optimizada);
      return { guion: contarReparto(sinPhis, configuracion), vista: { ...vista, funcion: sinPhis } };
    },
    aplicar,
    nivel: () => 0,
    abierto: () => null,
    anunciar: ({ anuncio }) => anuncio,
    narrar: ({ relato }) => ({ texto: relato }),
    piezas: ({ funcion, final, huecos, errores }) => [
      ...(funcion === null ? [] : virtualesDe(funcion).map(idDeVirtual)),
      ...huecos.map((_, hueco): IdPieza => `hueco-${hueco}`),
      ...((final ?? funcion)?.bloques ?? []).map(({ id }) => idDeBloque(id)),
      ...idsDeErrores(errores),
    ],
    examinar,
    invariantes: INVARIANTES,
  });
