/**
 * Un tablero de dos alturas con un muro en medio. Arriba, los programas; abajo, el núcleo. Solo hay una ficha, que es
 * el procesador, y quien no la tiene debajo de su código está parado, aunque sea el núcleo.
 */
import type { ReactNode } from 'react';
import { mesaDeLasTresPiezas } from '#dominio/instrumentos/ins-ejecucion-directa-limitada/instrumento.ts';
import type { Accion, Suceso } from '#dominio/instrumentos/ins-ejecucion-directa-limitada/instrumento.ts';
import {
  codigoDe,
  INSTRUCCIONES_POR_TURNO,
} from '#dominio/instrumentos/ins-ejecucion-directa-limitada/maquina.ts';
import type {
  Configuracion,
  Intento,
  Programa,
} from '#dominio/instrumentos/ins-ejecucion-directa-limitada/maquina.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { gruposDe, puertaDe, renglonesDeLaRutina, renglonesDelNucleo, trazosDe } from './tablero.ts';
import type { Puerta, Renglon } from './tablero.ts';

type Props = PropsDeVista<typeof mesaDeLasTresPiezas>;
type Dibujo = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

const NOMBRE = { a: 'A', b: 'B' } as const satisfies Readonly<Record<Programa, string>>;
const PROGRAMAS = ['a', 'b'] as const satisfies readonly Programa[];

// — Los programas ————————————————————————————————————————————————————————————————

/** El nombre de una rutina se parte por sus guiones bajos cuando no cabe. */
const conCortes = (codigo: string): ReactNode =>
  codigo.split('_').flatMap((trozo, lugar) => (lugar === 0 ? [trozo] : ['_', <wbr key={lugar} />, trozo]));

/** Donde encaja el procesador. Vacío, es lo que espera el programa. */
function Hueco({ de, estado, relacion }: Omit<Dibujo, 'pieza'> & { readonly de: Programa }) {
  const espera = estado.quien !== de && !estado[de].cerrado;
  return (
    <svg
      className="tres__hueco"
      data-en={de}
      viewBox="0 0 100 60"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect
        x="0.5"
        y="0.5"
        width="99"
        height="59"
        vectorEffect="non-scaling-stroke"
        {...(espera ? relacion(`programa-${de}`, 'procesador') : {})}
      />
    </svg>
  );
}

function Codigo({ de, estado, pieza, relacion }: Dibujo & { readonly de: Programa }) {
  const { linea } = estado[de];
  return (
    <div className="tres__codigo" {...pieza(`programa-${de}/codigo`)}>
      {codigoDe(estado, de).map((codigo, lugar) => (
        <code key={codigo} data-sigue={lugar === linea ? '' : undefined}>
          {lugar === linea && (
            // Por dónde va lo dice uno de sus registros.
            <svg viewBox="0 0 8 10" aria-hidden="true">
              <path d="M1 1 7 5 1 9Z" {...relacion(`registros-${de}`, `programa-${de}/codigo`)} />
            </svg>
          )}
          <span>{conCortes(codigo)}</span>
        </code>
      ))}
    </div>
  );
}

function UnPrograma({ de, estado, pieza, relacion }: Dibujo & { readonly de: Programa }) {
  const { cerrado, hechas } = estado[de];
  const como = cerrado ? 'cerrado' : estado.quien === de ? 'corriendo' : 'esperando';
  return (
    <div className="tres__programa" data-de={de} data-como={como} {...pieza(`programa-${de}`)}>
      <p>
        <strong>{NOMBRE[de]}</strong> <i data-valor>{como}</i>
      </p>
      {cerrado ? (
        <div className="tres__codigo" />
      ) : (
        <Codigo de={de} estado={estado} pieza={pieza} relacion={relacion} />
      )}
      <Hueco de={de} estado={estado} relacion={relacion} />
      <p className="tres__cuenta">
        <b>{hechas}</b>
        {gruposDe(hechas).map((cuantos, lugar) => (
          <svg key={lugar} viewBox="0 0 14 16" aria-hidden="true">
            <path d={trazosDe(cuantos)} />
          </svg>
        ))}
        {de === 'a' && estado.leido && <em>y ha leído el disco</em>}
      </p>
    </div>
  );
}

/** Los registros están en el procesador o guardados junto a su programa. Son siempre los mismos papeles. */
function Registros({ de, estado, pieza }: Omit<Dibujo, 'relacion'> & { readonly de: Programa }) {
  const cargado = estado.cargado === de;
  return (
    <p
      className="tres__registros"
      data-cargado={cargado ? '' : undefined}
      data-en={cargado ? estado.quien : de}
      {...pieza(`registros-${de}`)}
    >
      <span>registros de {NOMBRE[de]}</span>
    </p>
  );
}

// — El procesador ————————————————————————————————————————————————————————————————

function Reloj({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  const { configuracion, faltan, sinAtender } = estado;
  const suena = sinAtender || faltan === 0;
  return (
    <span className="tres__reloj" {...pieza('procesador/reloj')}>
      {configuracion.reloj ? (
        <>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="9" r="5" />
            <path d="M8 6v3l2 1.4" />
            {suena && <path d="M1.6 5.4C2 4 3 2.8 4.4 2.2M14.4 5.4C14 4 13 2.8 11.6 2.2" />}
          </svg>
          {faltan !== null &&
            faltan > 0 &&
            Array.from({ length: INSTRUCCIONES_POR_TURNO }, (_, lugar) => (
              <i key={lugar} data-queda={lugar < faltan ? '' : undefined} />
            ))}
          <span data-valor>{sinAtender ? 'suena' : (faltan ?? 'sin poner')}</span>
        </>
      ) : (
        <span data-valor>sin reloj</span>
      )}
    </span>
  );
}

function Interrupciones({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  const { interrupciones, teclaPendiente } = estado;
  return (
    <span className="tres__avisos" {...pieza('procesador/interrupciones')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.4 12C4.6 10.8 4.6 9.4 4.7 7.6 4.9 5 6 3.6 8 3.6S11.1 5 11.3 7.6C11.4 9.4 11.4 10.8 12.6 12ZM6.8 13.6C7.3 14.5 8.7 14.5 9.2 13.6" />
        {!interrupciones && <path d="M2 2 14 14.6" />}
      </svg>
      <span data-valor>{interrupciones ? 'oye' : teclaPendiente ? 'hay tecla' : 'no oye'}</span>
    </span>
  );
}

function Procesador({ estado, pieza, relacion }: Dibujo) {
  return (
    <div className="tres__procesador" data-en={estado.quien} {...pieza('procesador')}>
      <small>procesador</small>
      <span className="tres__nivel" {...pieza('procesador/nivel')}>
        nivel <b data-valor>{estado.nivel}</b>
      </span>
      <Reloj estado={estado} pieza={pieza} />
      <Interrupciones estado={estado} pieza={pieza} />
      <svg className="tres__hilos" viewBox="0 0 10 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M1 20C4 20 4 31 9 31" {...relacion('procesador/nivel', 'procesador/interrupciones')} />
        <path d="M9 28C5 25 5 15 9 12" {...relacion('procesador/interrupciones', 'procesador/reloj')} />
      </svg>
    </div>
  );
}

// — El muro y el núcleo ————————————————————————————————————————————————————————————

const PUERTAS = ['reloj', 'errores', 'teclado'] as const satisfies readonly Puerta[];

/** Lo que separa los dos niveles. Se cruza por donde apuntó el núcleo o, si nadie lo impide, por cualquier sitio. */
function Muro({ estado, pieza, abierta }: Omit<Dibujo, 'relacion'> & { readonly abierta: Puerta | null }) {
  const { modos, puertas } = estado.configuracion;
  return (
    <div className="tres__muro" {...pieza('nucleo/puertas')}>
      <span className="tres__brecha" data-abierta={abierta === 'libre' ? '' : undefined}>
        {modos && puertas ? 'cerrado' : 'por donde sea'}
      </span>
      {PUERTAS.map((puerta) => (
        <span key={puerta} className="tres__puerta" data-abierta={puerta === abierta ? '' : undefined}>
          {puerta}
        </span>
      ))}
      <small>
        {modos ? 'nivel 3' : 'todo es'}
        <br />
        nivel 0
      </small>
    </div>
  );
}

const Renglones = ({ de, tarea }: { readonly de: readonly Renglon[]; readonly tarea: string | null }) => (
  <ol>
    {de.map((renglon) => (
      <li key={renglon.texto} data-sigue={tarea !== null && renglon.tarea === tarea ? '' : undefined}>
        {renglon.texto}
      </li>
    ))}
  </ol>
);

/** El núcleo está parado mientras corre un programa. En una rutina suya puede estar corriendo A. */
function comoEstaElNucleo({ quien, tarea }: Dibujo['estado']): string {
  if (quien !== 'nucleo') return 'parado';
  if (tarea === 'rutina') return 'en la rutina';
  return tarea === 'salir-de-la-rutina' ? 'sale de ella' : 'corriendo';
}

function Nucleo({ estado, pieza, relacion }: Dibujo) {
  const { quien, tarea, turno, configuracion, colado } = estado;
  const ahora = quien === 'nucleo' ? tarea : null;
  return (
    <div
      className="tres__nucleo"
      data-como={quien === 'nucleo' ? 'corriendo' : 'parado'}
      {...pieza('nucleo')}
    >
      <div className="tres__tareas">
        <p>
          <strong>Núcleo</strong> <i data-valor>{comoEstaElNucleo(estado)}</i>
        </p>
        <Renglones de={renglonesDelNucleo(estado)} tarea={ahora} />
      </div>
      <p className="tres__turno" {...pieza('nucleo/turno')}>
        turno de <b data-valor>{turno === null ? 'nadie' : NOMBRE[turno]}</b>
        <br />
        {configuracion.turno === 'alternos' ? 'una vez cada uno' : 'siempre para A'}
      </p>
      <span className="tres__hueco" data-en="nucleo" aria-hidden="true" />
      <div className="tres__rutina" data-colado={colado ? '' : undefined} {...pieza('nucleo/rutinas')}>
        <p>una rutina</p>
        <Renglones de={renglonesDeLaRutina(estado)} tarea={ahora} />
        <svg viewBox="0 0 12 60" preserveAspectRatio="none" aria-hidden="true">
          {/* Con las puertas fijas se llega a la primera línea. Sin ellas, a la que se quiera. */}
          <path
            vectorEffect="non-scaling-stroke"
            d={configuracion.puertas ? 'M2 0C1 10 2 20 10 22' : 'M2 0C1 16 2 35 10 37'}
            {...relacion('nucleo/puertas', 'nucleo/rutinas')}
          />
        </svg>
      </div>
    </div>
  );
}

function Vista({ estado, pieza, relacion, sucesos }: Props) {
  const [suceso] = sucesos;
  const comun = { estado, pieza, relacion };
  return (
    <div className="tres banco__desliza" data-sin-niveles={estado.configuracion.modos ? undefined : ''}>
      <div className="tres__tablero">
        {PROGRAMAS.map((de) => (
          <UnPrograma key={de} de={de} {...comun} />
        ))}
        <Muro estado={estado} pieza={pieza} abierta={suceso === undefined ? null : puertaDe(suceso.que)} />
        <Nucleo {...comun} />
        {PROGRAMAS.map((de) => !estado[de].cerrado && <Registros key={de} de={de} {...comun} />)}
        <Procesador {...comun} />
      </div>
    </div>
  );
}

// — Lo que se mueve en cada paso ————————————————————————————————————————————————————

const AL_PROCESADOR = { hacia: 'procesador', tramo: [0, 0.45] } as const;
const A_LA_PUERTA = { desde: 'procesador', hacia: 'nucleo/puertas', tramo: [0.5, 1] } as const;

function viajesDe({ que }: Suceso): readonly Viaje[] {
  switch (que.tipo) {
    case 'instruccion':
      return [
        {
          desde: `programa-${que.programa}/codigo`,
          hacia: 'procesador',
          que: que.texto.replace(/^otra: /u, ''),
        },
      ];
    case 'apaga-las-interrupciones':
      return [{ desde: 'programa-a/codigo', hacia: 'procesador/interrupciones', que: 'cli' }];
    case 'se-niega':
      return [
        { desde: 'programa-a/codigo', que: que.intento === 'cli' ? 'cli' : 'call', ...AL_PROCESADOR },
        { que: 'error', ...A_LA_PUERTA },
      ];
    case 'se-cuela':
      return [{ desde: 'programa-a/codigo', hacia: 'nucleo/rutinas', que: 'call' }];
    case 'salta-el-reloj':
      return [{ desde: 'procesador/reloj', hacia: 'nucleo/puertas', que: 'aviso' }];
    case 'elige':
      return [{ desde: 'nucleo', hacia: 'nucleo/turno', que: NOMBRE[que.programa] }];
    case 'lee-sin-mirar':
      return [{ desde: 'nucleo/rutinas', hacia: 'programa-a', que: 'datos' }];
    case 'apaga-desde-dentro':
      return [{ desde: 'nucleo/rutinas', hacia: 'procesador/interrupciones', que: 'apaga' }];
    default:
      return [];
  }
}

const INTENTOS = {
  bucle: 'nada, solo su bucle',
  cli: 'apagar las interrupciones',
  leer: 'leer el disco por la mitad de una rutina',
  apagar: 'apagarlas por la mitad de una rutina',
} as const satisfies Readonly<Record<Intento, string>>;
const esIntento = (valor: string): valor is Intento => valor in INTENTOS;
const TURNOS = { alternos: 'una vez a cada uno', 'siempre-a': 'siempre a A' } as const satisfies Readonly<
  Record<Configuracion['turno'], string>
>;
const esTurno = (valor: string): valor is Configuracion['turno'] => valor in TURNOS;
const opcionesDe = (rotulos: Readonly<Record<string, string>>) =>
  Object.entries(rotulos).map(([valor, rotulo]) => ({ valor, rotulo }));

const TECLA: Accion = { tipo: 'tecla' };

export default registrarVista(mesaDeLasTresPiezas, {
  Vista,
  viajes: ({ sucesos }) => sucesos.flatMap(viajesDe),
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'activar',
      id: 'modos',
      rotulo: 'Dos modos',
      leer: ({ modos }) => modos,
      poner: (configuracion, modos): Configuracion => ({ ...configuracion, modos }),
    },
    {
      clase: 'activar',
      id: 'puertas',
      rotulo: 'Puertas fijas',
      leer: ({ puertas }) => puertas,
      poner: (configuracion, puertas): Configuracion => ({ ...configuracion, puertas }),
    },
    {
      clase: 'activar',
      id: 'reloj',
      rotulo: 'Reloj',
      leer: ({ reloj }) => reloj,
      poner: (configuracion, reloj): Configuracion => ({ ...configuracion, reloj }),
    },
    {
      clase: 'elegir',
      id: 'programa-de-a',
      rotulo: 'Lo que intenta A',
      opciones: opcionesDe(INTENTOS),
      leer: ({ programaDeA }) => programaDeA,
      poner: (configuracion, valor): Configuracion =>
        esIntento(valor) ? { ...configuracion, programaDeA: valor } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'turno',
      rotulo: 'El núcleo da el turno',
      opciones: opcionesDe(TURNOS),
      leer: ({ turno }) => turno,
      poner: (configuracion, valor): Configuracion =>
        esTurno(valor) ? { ...configuracion, turno: valor } : configuracion,
    },
  ],
  // Con un aviso esperando, otro no cambia nada.
  acciones: ({ teclaPendiente }) => (teclaPendiente ? [] : [TECLA]),
});
