/** Cómo se llega a la forma SSA, paso a paso y por dos caminos (`ins-construir-ssa-de-l`). */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Invariante, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { codigo, type ErrorDeL } from '../errores.ts';
import { motorDeGuion, numeroDe, pieza, type MotorDeGuion } from '../guion.ts';
import { examinarError, idsDeErrores } from '../piezas-de-error.ts';
import {
  escribirOperando,
  nombreDeBloque,
  nombreDeRegistro,
  predecesoresDe,
  type FuncionIr,
  type Instruccion,
  type Operando,
  type RegistroVirtual,
} from './ir.ts';
import {
  decirBloques,
  elegirFuncion,
  examinarIr,
  idDeBloque,
  idDeInstruccion,
  type Anadido,
  type ConfiguracionDeIr,
} from './piezas-de-ir.ts';
import { construirSsaDeBraun, type SucesoDeBraun } from './ssa-de-braun.ts';
import {
  cambiarFinal,
  construirSsa,
  mismoOperando,
  phiNueva,
  type FormaDeSsa,
  type SucesoDeSsa,
} from './ssa.ts';

export interface ConfiguracionDeSsa extends ConfiguracionDeIr {
  /** `cytron` calcula la dominancia y coloca las `phi` antes de renombrar; `braun` las busca al ir leyendo. */
  readonly metodo?: 'cytron' | 'braun';
  /** Solo con `cytron`: el otro método da siempre la podada. */
  readonly forma?: FormaDeSsa;
}

/** Un suceso con lo que se dice de él, que depende de los nombres de la función. */
export type SucesoDeConstruccion = (SucesoDeSsa | SucesoDeBraun) & {
  readonly anuncio: string;
  readonly relato: string;
  /** El registro que estrena, si estrena alguno. */
  readonly estrena: RegistroVirtual | null;
};

export interface VistaDeSsa {
  readonly configuracion: ConfiguracionDeSsa;
  /** La función según va quedando. `null` si el programa tiene errores. */
  readonly funcion: FuncionIr | null;
  /** Cuántos registros tenía antes de empezar. Los demás son versiones. */
  readonly iniciales: number;
  /** Los bloques en postorden inverso, cuando ya se sabe. */
  readonly orden: readonly number[];
  readonly vuelta: number;
  readonly inmediatos: readonly { readonly bloque: number; readonly dominador: number }[];
  readonly fronteras: readonly { readonly de: number; readonly bloque: number }[];
  /** Los dos bloques cuyo dominador común se está buscando, con el camino que han subido. */
  readonly encuentro: {
    readonly uno: number;
    readonly otro: number;
    readonly camino: readonly number[];
  } | null;
  /** La variable de la que se están colocando las `phi`. */
  readonly variable: number | null;
  /** Los bloques en los que está, de fuera adentro. */
  readonly abiertos: readonly number[];
  readonly sellados: readonly number[];
  readonly errores: readonly ErrorDeL[];
}

// Lo que se dice

function decirSuceso(
  suceso: SucesoDeSsa | SucesoDeBraun,
  funcion: FuncionIr,
): { readonly anuncio: string; readonly relato: string } {
  const bloque = (id: number): string => codigo(nombreDeBloque(funcion, id));
  const registro = (numero: number): string => codigo(nombreDeRegistro(funcion, numero));
  const operando = (uno: Operando): string => codigo(escribirOperando(funcion, uno));
  switch (suceso.tipo) {
    case 'orden':
      return {
        anuncio: 'Ordenar los bloques',
        relato: `En postorden inverso quedan así: ${decirBloques(funcion, suceso.orden)}.`,
      };
    case 'vuelta':
      return {
        anuncio: `Empezar la vuelta ${suceso.vuelta} por los bloques`,
        relato: `Empieza la vuelta ${suceso.vuelta} por los bloques.`,
      };
    case 'encuentra':
      return {
        anuncio: `Buscar por dónde se pasa siempre antes de ${bloque(suceso.bloque)}`,
        relato: `A ${bloque(suceso.bloque)} se llega desde ${bloque(suceso.uno)} y desde ${bloque(suceso.otro)}. Subiendo de dominador en dominador, los dos se encuentran en ${bloque(suceso.comun)}.`,
      };
    case 'inmediato':
      return {
        anuncio: `Apuntar el dominador de ${bloque(suceso.bloque)}`,
        relato: `El dominador inmediato de ${bloque(suceso.bloque)} es ${bloque(suceso.dominador)}.${
          suceso.cambia ? '' : ' Ya lo era.'
        }`,
      };
    case 'estable':
      return {
        anuncio: 'Dar por buenos los dominadores',
        relato: 'En la última vuelta no ha cambiado ninguno, así que ya son los definitivos.',
      };
    case 'frontera':
      return {
        anuncio: `Mirar hasta dónde domina ${bloque(suceso.de)}`,
        relato:
          suceso.de === suceso.bloque
            ? `${bloque(suceso.bloque)} está en su propia frontera: se vuelve a él desde ${bloque(suceso.desde)}, al que domina.`
            : suceso.de === suceso.desde
              ? `${bloque(suceso.de)} sigue por ${bloque(suceso.bloque)}, pero no lo domina: también se llega por otro lado. Ahí está su frontera.`
              : `${bloque(suceso.de)} domina a ${bloque(suceso.desde)}, que sigue por ${bloque(suceso.bloque)}, pero no domina a ${bloque(suceso.bloque)}. Ahí está su frontera.`,
      };
    case 'variable':
      return {
        anuncio: `Colocar las \`phi\` de ${registro(suceso.registro)}`,
        relato: `${registro(suceso.registro)} recibe valor en ${decirBloques(funcion, suceso.bloques)}.`,
      };
    case 'phi':
      return {
        anuncio: `Mirar la frontera de ${bloque(suceso.porque)}`,
        relato: `${bloque(suceso.bloque)} está en la frontera de ${bloque(suceso.porque)}: ahí se juntan dos caminos, y el que pasa por ${bloque(suceso.porque)} trae su propio valor de ${registro(suceso.registro)}. ${
          suceso.id === null
            ? 'Nadie va a leerla después, y no se pone ninguna `phi`.'
            : 'Hace falta una `phi`.'
        }`,
      };
    case 'entra':
      return {
        anuncio: `Entrar en ${bloque(suceso.bloque)}`,
        relato: `Entra en ${bloque(suceso.bloque)}.`,
      };
    case 'sale':
      return {
        anuncio: `Salir de ${bloque(suceso.bloque)}`,
        relato: `Ha terminado con ${bloque(suceso.bloque)}.`,
      };
    case 'version':
      return {
        anuncio: `Estrenar otra versión de ${registro(suceso.registro)}`,
        relato: {
          parametro: `${registro(suceso.registro)} llega con un valor, que desde ahora se llama ${registro(suceso.nuevo)}.`,
          phi: `Lo que elija la \`phi\` de ${registro(suceso.registro)} se llama ${registro(suceso.nuevo)}.`,
          instruccion: `Aquí ${registro(suceso.registro)} recibe un valor, que desde ahora se llama ${registro(suceso.nuevo)}.`,
        }[suceso.por],
      };
    case 'lectura':
      return {
        anuncio: `Resolver una lectura de ${registro(suceso.registro)}`,
        relato:
          suceso.valor.clase === 'indefinido'
            ? `Por este camino ${registro(suceso.registro)} todavía no tiene valor.`
            : `Lo que vale ahí ${registro(suceso.registro)} es ${operando(suceso.valor)}.`,
      };
    case 'busca': {
      const donde = `${registro(suceso.registro)} en ${bloque(suceso.bloque)}`;
      const porque = {
        suya: 'Ese bloque ya sabe cuál es.',
        uno: 'Solo se llega desde otro, así que hay que preguntarle a él.',
        varios: 'Se llega desde varios. Pone una `phi` y les pregunta a todos.',
        abierto: 'Falta por traducir alguno de los que llegan a él. Pone una `phi` y la deja a medias.',
        nadie: 'Es el primero de la función, y ahí todavía no tiene valor.',
      };
      return { anuncio: `Buscar ${donde}`, relato: `Busca ${donde}. ${porque[suceso.porque]}` };
    }
    case 'abre':
      return {
        anuncio: `Poner una \`phi\` de ${registro(suceso.registro)}`,
        relato: `En ${bloque(suceso.bloque)} hay una \`phi\` nueva, ${registro(suceso.nuevo)}, que todavía no tiene operandos.`,
      };
    case 'sobra':
      return {
        anuncio: `Quitar ${registro(suceso.nuevo)}`,
        relato: `Todos los caminos traen a ${registro(suceso.nuevo)} el mismo valor, ${operando(suceso.por)}. La \`phi\` sobra, y donde se leía queda ese valor.`,
      };
    case 'sella':
      return {
        anuncio: `Sellar ${bloque(suceso.bloque)}`,
        relato: `Ya se conocen todos los bloques desde los que se llega a ${bloque(suceso.bloque)}. Si tenía alguna \`phi\` a medias, ya se puede acabar.`,
      };
  }
}

// Lo que cambia en la función

const enElBloque = (
  funcion: FuncionIr,
  bloque: number,
  cambiar: (instrucciones: readonly Instruccion[]) => readonly Instruccion[],
): FuncionIr => ({
  ...funcion,
  bloques: funcion.bloques.map((uno) =>
    uno.id === bloque ? { ...uno, instrucciones: cambiar(uno.instrucciones) } : uno,
  ),
});

function ponerPhi(funcion: FuncionIr, bloque: number, phi: Instruccion): FuncionIr {
  return enElBloque(funcion, bloque, (instrucciones) => {
    const lugar = instrucciones.filter(({ operacion }) => operacion === 'phi').length;
    return instrucciones.toSpliced(lugar, 0, phi);
  });
}

function cambiarFuncion(funcion: FuncionIr, suceso: SucesoDeConstruccion): FuncionIr {
  const llegan = (bloque: number): readonly number[] => predecesoresDe(funcion.bloques).get(bloque) ?? [];
  switch (suceso.tipo) {
    case 'orden':
      return { ...funcion, bloques: funcion.bloques.filter(({ id }) => suceso.orden.includes(id)) };
    case 'phi': {
      const { id, registro, bloque } = suceso;
      if (id === null) return funcion;
      const vienen = llegan(bloque);
      const operandos = vienen.map((): Operando => ({ clase: 'registro', registro }));
      const nodo = funcion.bloques.find((uno) => uno.id === bloque)?.final.nodo ?? funcion.nodo;
      return ponerPhi(funcion, bloque, phiNueva(id, registro, operandos, vienen, nodo));
    }
    case 'abre': {
      const { id, nuevo, bloque } = suceso;
      const nodo = funcion.bloques.find((uno) => uno.id === bloque)?.final.nodo ?? funcion.nodo;
      return ponerPhi(funcion, bloque, phiNueva(id, nuevo, [], [], nodo));
    }
    case 'version': {
      const { nuevo, bloque, por, cual } = suceso;
      if (por === 'parametro') return { ...funcion, parametros: funcion.parametros.with(cual, nuevo) };
      return enElBloque(funcion, bloque, (instrucciones) =>
        instrucciones.map((una) => (una.id === cual ? { ...una, destino: nuevo } : una)),
      );
    }
    case 'lectura': {
      const { valor, bloque, instruccion, lugar } = suceso;
      if (instruccion === null) {
        return {
          ...funcion,
          bloques: funcion.bloques.map((uno) =>
            uno.id === bloque ? { ...uno, final: cambiarFinal(uno.final, () => valor) } : uno,
          ),
        };
      }
      return enElBloque(funcion, bloque, (instrucciones) =>
        instrucciones.map((una) => {
          if (una.id !== instruccion) return una;
          // Las de Braun nacen sin operandos y los van recibiendo uno a uno.
          if (lugar >= una.operandos.length) {
            const desde = llegan(bloque)[lugar] ?? -1;
            return { ...una, operandos: [...una.operandos, valor], vienen: [...una.vienen, desde] };
          }
          return { ...una, operandos: una.operandos.with(lugar, valor) };
        }),
      );
    }
    case 'sobra': {
      const { nuevo, por, id } = suceso;
      const quitada: Operando = { clase: 'registro', registro: nuevo };
      const cambiar = (operando: Operando): Operando => (mismoOperando(operando, quitada) ? por : operando);
      return {
        ...funcion,
        bloques: funcion.bloques.map((bloque) => ({
          ...bloque,
          instrucciones: bloque.instrucciones
            .filter((una) => una.id !== id)
            .map((una) => ({ ...una, operandos: una.operandos.map(cambiar) })),
          final: cambiarFinal(bloque.final, cambiar),
        })),
      };
    }
    case 'entra':
    case 'sale':
    case 'vuelta':
    case 'estable':
    case 'inmediato':
    case 'encuentra':
    case 'frontera':
    case 'variable':
    case 'busca':
    case 'sella':
      return funcion;
  }
}

function aplicar(vista: VistaDeSsa, suceso: SucesoDeConstruccion): VistaDeSsa {
  if (vista.funcion === null) return vista;
  const { estrena } = suceso;
  const cambiada = cambiarFuncion(vista.funcion, suceso);
  const funcion = estrena === null ? cambiada : { ...cambiada, registros: [...cambiada.registros, estrena] };
  const nueva = { ...vista, funcion, encuentro: null };
  switch (suceso.tipo) {
    case 'orden':
      return { ...nueva, orden: suceso.orden };
    case 'vuelta':
      return { ...nueva, vuelta: suceso.vuelta };
    case 'encuentra': {
      const { uno, otro, camino } = suceso;
      return { ...nueva, encuentro: { uno, otro, camino } };
    }
    case 'inmediato': {
      const { bloque, dominador } = suceso;
      const otros = vista.inmediatos.filter((uno) => uno.bloque !== bloque);
      return { ...nueva, inmediatos: [...otros, { bloque, dominador }] };
    }
    case 'frontera':
      return { ...nueva, fronteras: [...vista.fronteras, { de: suceso.de, bloque: suceso.bloque }] };
    case 'variable':
      return { ...nueva, variable: suceso.registro };
    case 'entra':
      return { ...nueva, variable: null, abiertos: [...vista.abiertos, suceso.bloque] };
    case 'sale':
      return { ...nueva, abiertos: vista.abiertos.slice(0, -1) };
    case 'sella':
      return { ...nueva, sellados: [...vista.sellados, suceso.bloque] };
    case 'phi':
    case 'abre':
    case 'version':
    case 'lectura':
    case 'sobra':
    case 'busca':
    case 'estable':
      return nueva;
  }
}

// Las piezas

function delBloque({ orden, inmediatos, fronteras, sellados }: VistaDeSsa, bloque: number): Anadido {
  const lugar = orden.indexOf(bloque);
  const suyo = inmediatos.find((uno) => uno.bloque === bloque);
  return {
    ...(sellados.includes(bloque) && { explicacion: 'Está sellado: se conocen todos.' }),
    cifras:
      lugar === -1
        ? []
        : [{ nombre: 'lugar en postorden inverso', valor: String(lugar + 1), categoria: 'implementacion' }],
    relaciones: [
      ...(suyo === undefined
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: idDeBloque(suyo.dominador),
              explicacion: 'Es su dominador inmediato: siempre se pasa por él antes de llegar aquí.',
            } as const,
          ]),
      ...fronteras
        .filter(({ de }) => de === bloque)
        .map((frontera): RelacionViva => ({
          tipo: 'alimenta',
          hacia: idDeBloque(frontera.bloque),
          explicacion:
            'Está en su frontera de dominancia: los valores que salen de aquí se juntan ahí con otros.',
        })),
    ],
  };
}

function examinar(vista: VistaDeSsa, id: IdPieza): PiezaViva | null {
  const { configuracion, funcion, iniciales } = vista;
  const { elegida } = elegirFuncion(configuracion);
  if (elegida === null || funcion === null) return examinarError(vista.errores, id);
  const deVersion = numeroDe(id, 'version');
  const registro = deVersion === null || deVersion < iniciales ? undefined : funcion.registros[deVersion];
  if (deVersion !== null && registro !== undefined) {
    const define = funcion.bloques
      .flatMap(({ instrucciones }) => instrucciones)
      .find(({ destino }) => destino === deVersion);
    const esParametro = funcion.parametros.includes(deVersion);
    return pieza({
      id,
      nombre: `Versión ${registro.version} de ${codigo(registro.nombre === '' ? 'un resultado' : registro.nombre)}`,
      valor: codigo(nombreDeRegistro(funcion, deVersion)),
      explicacion: esParametro
        ? 'Es lo que valía al llamar a la función.'
        : define === undefined
          ? 'Era de una `phi` que sobraba. Ya no la usa nadie.'
          : 'Solo hay una instrucción que le da valor. Si está en un bucle, le da uno en cada vuelta.',
      relaciones:
        define === undefined
          ? []
          : [{ tipo: 'necesita', hacia: idDeInstruccion(define.id), explicacion: 'Ahí recibe su valor.' }],
    });
  }
  return examinarIr(elegida, funcion, id, { bloque: (bloque) => delBloque(vista, bloque) });
}

const INVARIANTES: readonly Invariante<VistaDeSsa>[] = [
  {
    nombre: 'cada versión recibe valor en un solo sitio',
    seCumple: ({ funcion, iniciales }) => {
      const destinos = (funcion?.bloques ?? []).flatMap(({ instrucciones }) =>
        instrucciones.flatMap(({ destino }) => (destino === null || destino < iniciales ? [] : [destino])),
      );
      return new Set(destinos).size === destinos.length;
    },
  },
  {
    nombre: 'las `phi` van delante de todo lo demás',
    seCumple: ({ funcion }) =>
      (funcion?.bloques ?? []).every(({ instrucciones }) => {
        const primera = instrucciones.findIndex(({ operacion }) => operacion !== 'phi');
        return primera === -1 || instrucciones.slice(primera).every(({ operacion }) => operacion !== 'phi');
      }),
  },
];

export const motorDeSsa: MotorDeGuion<ConfiguracionDeSsa, VistaDeSsa, SucesoDeConstruccion> = motorDeGuion({
  id: 'ins-construir-ssa-de-l',
  preparar: (configuracion) => {
    const { errores, elegida } = elegirFuncion(configuracion);
    const vacia = { orden: [], vuelta: 0, inmediatos: [], fronteras: [], abiertos: [], sellados: [] };
    const vista = { ...vacia, configuracion, encuentro: null, variable: null, errores };
    if (elegida === null) return { guion: [], vista: { ...vista, funcion: null, iniciales: 0 } };
    const { funcion } = elegida;
    const { metodo = 'cytron', forma = 'podada' } = configuracion;
    const sucesos: (SucesoDeSsa | SucesoDeBraun)[] = [];
    const apuntar = (suceso: SucesoDeSsa | SucesoDeBraun): void => {
      sucesos.push(suceso);
    };
    const acabada =
      metodo === 'braun' ? construirSsaDeBraun(funcion, apuntar) : construirSsa(funcion, forma, apuntar);
    const guion = sucesos.map((suceso): SucesoDeConstruccion => ({
      ...suceso,
      ...decirSuceso(suceso, { ...funcion, registros: acabada.registros }),
      estrena:
        'nuevo' in suceso && suceso.tipo !== 'sobra' ? (acabada.registros[suceso.nuevo] ?? null) : null,
    }));
    // El método de Braun solo traduce los bloques a los que se llega, que son los que quedan al final.
    const quedan = new Set(acabada.bloques.map(({ id }) => id));
    const inicial =
      metodo === 'braun'
        ? { ...funcion, bloques: funcion.bloques.filter(({ id }) => quedan.has(id)) }
        : funcion;
    return { guion, vista: { ...vista, funcion: inicial, iniciales: funcion.registros.length } };
  },
  aplicar,
  nivel: ({ tipo }) => (tipo === 'entra' ? 1 : tipo === 'sale' ? -1 : 0),
  abierto: ({ funcion, abiertos }) => {
    const bloque = abiertos.at(-1);
    return funcion === null || bloque === undefined ? null : codigo(nombreDeBloque(funcion, bloque));
  },
  anunciar: ({ anuncio }) => anuncio,
  narrar: ({ relato }) => ({ texto: relato }),
  piezas: ({ funcion, iniciales, errores }) => [
    ...(funcion?.bloques ?? []).map(({ id }) => idDeBloque(id)),
    ...(funcion?.registros ?? []).slice(iniciales).map((_, lugar): IdPieza => `version-${iniciales + lugar}`),
    ...idsDeErrores(errores),
  ],
  examinar,
  invariantes: INVARIANTES,
});
