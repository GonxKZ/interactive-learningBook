/** El generador de x86-64, con cada instrucción junto a las que cubre (`ins-generador-x86-de-l`). */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Invariante, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { codigo, type ErrorDeL } from '../errores.ts';
import { motorDeGuion, numeroDe, pieza, type MotorDeGuion } from '../guion.ts';
import { examinarError, idsDeErrores } from '../piezas-de-error.ts';
import { en } from '../tablas.ts';
import { glosarX86 } from './glosas-x86.ts';
import {
  escribirFinal,
  escribirInstruccion,
  nombreDeRegistro,
  operandosDeFinal,
  usaSusRegistros,
  type FuncionIr,
  type Instruccion,
  type Operando,
} from './ir.ts';
import { enSsa, optimizar, type NombreDePase } from './pases.ts';
import {
  elegirFuncion,
  examinarIr,
  idDeBloque,
  idDeFinal,
  idDeInstruccion,
  type ConfiguracionDeIr,
} from './piezas-de-ir.ts';
import { seLee } from './seleccion.ts';
import { quitarPhis } from './sin-ssa.ts';
import { generarX86, nombreDeFisico, type FuncionX86, type InstruccionX86 } from './x86.ts';

export interface ConfiguracionDeX86 extends ConfiguracionDeIr {
  /** Los pases que se aplican antes de traducir. */
  readonly pases?: readonly NombreDePase[];
}

/** Lo que se gana metiendo una cuenta dentro de otra. */
export type Ahorro = 'una-instruccion' | 'guardar-el-resultado' | 'el-no';
const ahorroDe = ({ operacion }: Instruccion): Ahorro =>
  operacion === 'NO' ? 'el-no' : seLee(operacion) ? 'una-instruccion' : 'guardar-el-resultado';

export type SucesoDeX86 = { readonly anuncio: string; readonly relato: string } &
  /** Una cuenta que hará la misma instrucción que la usa. `por` es `null` si es la última línea del bloque. */
  (
    | {
        readonly tipo: 'lleva';
        readonly cuenta: number;
        readonly por: number | null;
        readonly bloque: number;
        readonly ahorro: Ahorro;
      }
    | {
        readonly tipo: 'reparte';
        readonly asignados: readonly { readonly registro: number; readonly fisico: string }[];
      }
    | { readonly tipo: 'bloque'; readonly etiqueta: string; readonly bloque: number | null }
    | { readonly tipo: 'escribe'; readonly instruccion: InstruccionX86; readonly glosa: string }
  );

export interface VistaDeX86 {
  readonly configuracion: ConfiguracionDeX86;
  /** La función de la que se parte, sin `phi`. */
  readonly funcion: FuncionIr | null;
  readonly llevadas: readonly {
    readonly cuenta: number;
    readonly por: number | null;
    readonly bloque: number;
    readonly ahorro: Ahorro;
  }[];
  readonly asignados: readonly { readonly registro: number; readonly fisico: string }[];
  readonly bloques: readonly {
    readonly etiqueta: string;
    readonly bloque: number | null;
    readonly instrucciones: readonly number[];
  }[];
  readonly escritas: readonly (InstruccionX86 & { readonly glosa: string; readonly en: number })[];
  readonly errores: readonly ErrorDeL[];
}

/** Las cuentas que se lleva cada instrucción, sacadas de la función que ya las tiene dentro. */
function contarLlevadas(funcion: FuncionIr, conCuentas: FuncionIr): readonly SucesoDeX86[] {
  const originales = new Map(
    funcion.bloques.flatMap(({ instrucciones }) => instrucciones.map((una) => [una.id, una] as const)),
  );
  const escribir = (id: number): string => {
    const original = originales.get(id);
    return codigo(original === undefined ? '' : escribirInstruccion(funcion, original));
  };
  return conCuentas.bloques.flatMap(({ id: bloque, instrucciones, final }) => {
    const suelto = funcion.bloques.find((uno) => uno.id === bloque)?.final ?? final;
    // Un `no` que cabe en el salto no mira nada: quien mira sigue siendo el salto.
    const contar = (
      operandos: readonly Operando[],
      por: number | null,
      salta = por === null,
    ): readonly SucesoDeX86[] => {
      const quien = por === null ? codigo(escribirFinal(funcion, suelto)) : escribir(por);
      return operandos.flatMap((operando): readonly SucesoDeX86[] => {
        if (operando.clase !== 'cuenta') return [];
        const { cuenta } = operando;
        const ahorro = ahorroDe(cuenta);
        const gana = {
          'una-instruccion': 'Una sola instrucción de la máquina hará las dos cosas.',
          'guardar-el-resultado': `${salta ? 'El salto' : 'El `no`'} mirará lo que deja la comparación en los indicadores. No hace falta guardar antes un \`cierto\` o un \`falso\`.`,
          'el-no': `No hace falta ninguna instrucción: ${salta ? 'se salta' : 'se mira'} al revés.`,
        }[ahorro];
        return [
          {
            tipo: 'lleva',
            cuenta: cuenta.id,
            por,
            bloque,
            ahorro,
            anuncio: `Ver qué cabe en ${quien}`,
            relato: `${escribir(cuenta.id)} cabe dentro de ${quien}. ${gana}`,
          },
          ...contar(cuenta.operandos, cuenta.id, salta),
        ];
      });
    };
    return [
      ...instrucciones.flatMap(({ id, operandos }) => contar(operandos, id)),
      ...contar(operandosDeFinal(final), null),
    ];
  });
}

function contarGeneracion(funcion: FuncionIr, generada: FuncionX86): readonly SucesoDeX86[] {
  const { reparto, bloques } = generada;
  const asignados = Array.from(reparto.fisicos, ([registro, fisico]) => ({
    registro,
    fisico: nombreDeFisico(fisico),
  }));
  const usados = Array.from(new Set(asignados.map(({ fisico }) => fisico)));
  const enLaPila = reparto.huecos === 1 ? '1 valor vive' : `${reparto.huecos} valores viven`;
  return [
    ...contarLlevadas(funcion, reparto.funcion),
    {
      tipo: 'reparte',
      asignados,
      anuncio: 'Repartir los registros de la máquina',
      relato: `${
        usados.length === 0
          ? 'No hace falta ningún registro.'
          : `Se usan ${usados.length === 1 ? '1 registro' : `${usados.length} registros`}: ${codigo(usados.join(', '))}.`
      }${reparto.huecos === 0 ? '' : ` ${enLaPila} en la pila.`}`,
    },
    ...bloques.flatMap(({ etiqueta, bloque, instrucciones }): readonly SucesoDeX86[] => [
      {
        tipo: 'bloque',
        etiqueta,
        bloque,
        anuncio: `Empezar ${codigo(etiqueta)}`,
        relato: `Empieza ${codigo(etiqueta)}.`,
      },
      ...glosarX86(instrucciones.map(({ texto }) => texto)).map((glosa, lugar): SucesoDeX86 => {
        const instruccion = en(instrucciones, lugar);
        const texto = codigo(instruccion.texto);
        return {
          tipo: 'escribe',
          instruccion,
          glosa,
          anuncio: `Escribir ${texto}`,
          relato: `Escribe ${texto}. ${glosa}`,
        };
      }),
    ]),
  ];
}

function aplicar(vista: VistaDeX86, suceso: SucesoDeX86): VistaDeX86 {
  const { llevadas, bloques, escritas } = vista;
  switch (suceso.tipo) {
    case 'lleva': {
      const { cuenta, por, bloque, ahorro } = suceso;
      return { ...vista, llevadas: [...llevadas, { cuenta, por, bloque, ahorro }] };
    }
    case 'reparte':
      return { ...vista, asignados: suceso.asignados };
    case 'bloque': {
      const { etiqueta, bloque } = suceso;
      return { ...vista, bloques: [...bloques, { etiqueta, bloque, instrucciones: [] }] };
    }
    case 'escribe': {
      const { instruccion, glosa } = suceso;
      const ultimo = bloques.length - 1;
      return {
        ...vista,
        escritas: [...escritas, { ...instruccion, glosa, en: ultimo }],
        bloques: bloques.map((bloque, lugar) =>
          lugar === ultimo
            ? { ...bloque, instrucciones: [...bloque.instrucciones, escritas.length] }
            : bloque,
        ),
      };
    }
  }
}

const idDeEscrita = (numero: number): IdPieza => `x86-${numero}`;
const idDeTrozo = (numero: number): IdPieza => `trozo-${numero}`;

function examinar(vista: VistaDeX86, id: IdPieza): PiezaViva | null {
  const { configuracion, funcion, llevadas, asignados, bloques, escritas, errores } = vista;
  const { elegida } = elegirFuncion(configuracion);
  if (elegida === null || funcion === null) return examinarError(errores, id);

  const deTrozo = numeroDe(id, 'trozo');
  const trozo = deTrozo === null ? undefined : bloques[deTrozo];
  if (trozo !== undefined) {
    const { etiqueta, bloque, instrucciones } = trozo;
    return pieza({
      id,
      nombre: `Trozo ${codigo(etiqueta)}`,
      valor: instrucciones.length === 1 ? '1 instrucción' : `${instrucciones.length} instrucciones`,
      explicacion:
        bloque === null
          ? 'No sale de ningún bloque: es la entrada de la función o un sitio donde el programa se para.'
          : 'Un salto solo puede caer en su principio.',
      partes: instrucciones.map(idDeEscrita),
      relaciones:
        bloque === null
          ? []
          : [
              {
                tipo: 'traduce',
                hacia: idDeBloque(bloque),
                explicacion:
                  bloques.filter((otro) => otro.bloque === bloque).length === 1
                    ? 'Hace lo mismo que ese bloque.'
                    : 'Hace una parte de ese bloque.',
              },
            ],
    });
  }
  const deEscrita = numeroDe(id, 'x86');
  const escrita = deEscrita === null ? undefined : escritas[deEscrita];
  if (escrita !== undefined) {
    const { texto, glosa, cubre, nodo, en: lugar } = escrita;
    const suyo = bloques[lugar]?.bloque ?? null;
    const finales = llevadas.filter(({ por, cuenta }) => por === null && cubre.includes(cuenta));
    return pieza({
      id,
      padre: idDeTrozo(lugar),
      nombre: `Instrucción ${codigo(texto.split(' ')[0] ?? '')}`,
      valor: codigo(texto),
      explicacion: glosa,
      cifras: [{ nombre: 'sale de', valor: elegida.origen(nodo).sitio, categoria: 'implementacion' }],
      relaciones: [
        ...cubre.flatMap((instruccion): readonly RelacionViva[] =>
          funcion.bloques.some(({ instrucciones }) => instrucciones.some((una) => una.id === instruccion))
            ? [
                {
                  tipo: 'traduce',
                  hacia: idDeInstruccion(instruccion),
                  explicacion: cubre.length === 1 ? 'Hace su trabajo.' : 'Hace una parte de su trabajo.',
                },
              ]
            : [],
        ),
        ...(suyo !== null && finales.length > 0
          ? [{ tipo: 'traduce', hacia: idDeFinal(suyo), explicacion: 'Compara y salta por ella.' } as const]
          : []),
      ],
    });
  }
  return examinarIr(elegida, funcion, id, {
    instruccion: (instruccion) => {
      const llevada = llevadas.find(({ cuenta }) => cuenta === instruccion);
      const suya = funcion.bloques
        .flatMap(({ instrucciones }) => instrucciones)
        .find((una) => una.id === instruccion);
      const fisico = asignados.find(({ registro }) => registro === suya?.destino)?.fisico;
      if (llevada !== undefined) {
        const hacia = llevada.por === null ? idDeFinal(llevada.bloque) : idDeInstruccion(llevada.por);
        const explicacion = {
          'una-instruccion': 'La hará la misma instrucción de la máquina.',
          'guardar-el-resultado': 'Ahí se mira lo que deja en los indicadores.',
          'el-no': 'No necesita ninguna instrucción: ahí se mira al revés.',
        }[llevada.ahorro];
        return { relaciones: [{ tipo: 'alimenta', hacia, explicacion }] };
      }
      if (fisico === undefined || suya?.destino === null || suya === undefined) return {};
      return {
        explicacion: `${codigo(nombreDeRegistro(funcion, suya.destino))} va en ${codigo(fisico)}.`,
      };
    },
  });
}

const INVARIANTES: readonly Invariante<VistaDeX86>[] = [
  {
    nombre: 'ninguna cuenta la llevan dos instrucciones',
    seCumple: ({ llevadas }) => new Set(llevadas.map(({ cuenta }) => cuenta)).size === llevadas.length,
  },
  {
    nombre: 'cada instrucción escrita está en su trozo, y en orden',
    seCumple: ({ bloques, escritas }) => {
      const puestas = bloques.flatMap(({ instrucciones }, en) => instrucciones.map((cual) => ({ cual, en })));
      return (
        puestas.length === escritas.length &&
        puestas.every(({ cual, en }, lugar) => cual === lugar && escritas[lugar]?.en === en)
      );
    },
  },
  {
    nombre: 'las instrucciones solo usan registros de su función',
    seCumple: ({ funcion }) => funcion === null || usaSusRegistros(funcion),
  },
];

export const motorDeX86: MotorDeGuion<ConfiguracionDeX86, VistaDeX86, SucesoDeX86> = motorDeGuion({
  id: 'ins-generador-x86-de-l',
  preparar: (configuracion) => {
    const { errores, elegida } = elegirFuncion(configuracion);
    const vista = { configuracion, llevadas: [], asignados: [], bloques: [], escritas: [], errores };
    if (elegida === null) return { guion: [], vista: { ...vista, funcion: null } };
    const { comprobado, programa, funcion } = elegida;
    const optimizado = optimizar(enSsa(programa), configuracion.pases ?? []);
    const sinPhis = quitarPhis(optimizado.funciones.get(funcion.nodo) ?? funcion);
    const generada = generarX86(comprobado, optimizado).funciones.find(({ nodo }) => nodo === funcion.nodo);
    return {
      guion: generada === undefined ? [] : contarGeneracion(sinPhis, generada),
      vista: { ...vista, funcion: sinPhis },
    };
  },
  aplicar,
  nivel: () => 0,
  abierto: () => null,
  anunciar: ({ anuncio }) => anuncio,
  narrar: ({ relato }) => ({ texto: relato }),
  piezas: ({ funcion, bloques, errores }) => [
    ...(funcion?.bloques ?? []).map(({ id }) => idDeBloque(id)),
    ...bloques.map((_, lugar) => idDeTrozo(lugar)),
    ...idsDeErrores(errores),
  ],
  examinar,
  invariantes: INVARIANTES,
});
