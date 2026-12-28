/**
 * Un tablero de dos alturas con un muro en medio. Arriba, los programas; abajo, el núcleo. A la derecha hay un carril con
 * tres huecos, y una sola ficha, que es el procesador. Quien no la tiene en su hueco está parado, aunque sea el núcleo.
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
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import {
  gruposDe,
  HUECOS,
  puertaDe,
  registrosEn,
  renglonesDeLaRutina,
  renglonesDelNucleo,
  trazosDe,
} from './tablero.ts';
import type { Puerta, Renglon } from './tablero.ts';

type Props = PropsDeVista<typeof mesaDeLasTresPiezas>;
type Parte = Pick<Props, 'estado' | 'pieza' | 'relacion'>;
type ConAnterior = Pick<Props, 'estado' | 'anterior' | 'pieza'>;

const NOMBRE = { a: 'A', b: 'B' } as const satisfies Readonly<Record<Programa, string>>;
const PROGRAMAS = ['a', 'b'] as const satisfies readonly Programa[];
const con = (medidas: Medidas): Medidas => medidas;
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — Los programas ————————————————————————————————————————————————————————————————————————————————————

/** El nombre de una rutina se parte por sus guiones bajos cuando no cabe. */
const conCortes = (codigo: string): ReactNode =>
  codigo.split('_').flatMap((trozo, lugar) => (lugar === 0 ? [trozo] : ['_', <wbr key={lugar} />, trozo]));

function Codigo({ de, estado, pieza, relacion }: Parte & { readonly de: Programa }) {
  const { linea } = estado[de];
  return (
    <div className="tres__codigo" {...pieza(`programa-${de}/codigo`)}>
      {codigoDe(estado, de).map((codigo, lugar) => (
        <code key={codigo} data-sigue={si(lugar === linea)}>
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

/** Una hoja con su código a la izquierda y el hueco del procesador a la derecha. */
function UnPrograma({ de, estado, pieza, relacion }: Parte & { readonly de: Programa }) {
  const { cerrado, hechas } = estado[de];
  const como = cerrado ? 'cerrado' : estado.quien === de ? 'corriendo' : 'esperando';
  return (
    <div className="tres__hoja" data-de={de} data-como={como}>
      <p className="tres__nombre" {...pieza(`programa-${de}`)}>
        <strong>{NOMBRE[de]}</strong> <span data-valor>{como}</span>
      </p>
      {!cerrado && <Codigo de={de} estado={estado} pieza={pieza} relacion={relacion} />}
      <p className="tres__cuenta">
        <b>{hechas}</b>
        {gruposDe(hechas).map((cuantos, lugar) => (
          <svg key={lugar} viewBox="0 0 14 16" aria-hidden="true">
            <path d={trazosDe(cuantos)} />
          </svg>
        ))}
        {de === 'a' && estado.leido && <em>leyó el disco</em>}
      </p>
    </div>
  );
}

/** Donde encaja el procesador. Vacío, es lo que espera el programa. */
function Hueco({ de, estado, relacion }: Omit<Parte, 'pieza'> & { readonly de: Programa | 'nucleo' }) {
  const espera = de !== 'nucleo' && estado.quien !== de && !estado[de].cerrado;
  return (
    <i
      className="tres__hueco"
      data-en={de}
      {...(espera ? relacion(`programa-${de}`, 'procesador') : { 'aria-hidden': true })}
    />
  );
}

/** Los registros están en el procesador o guardados en el hueco de su programa. Son siempre los mismos papeles. */
function Registros({ de, estado, anterior, pieza }: ConAnterior & { readonly de: Programa }) {
  const ahora = registrosEn(estado, de);
  const antes = registrosEn(anterior ?? estado, de);
  return (
    <p
      className="tres__registros"
      data-cargado={si(ahora.cargado)}
      data-en={ahora.hueco}
      style={con({
        '--en': HUECOS[ahora.hueco],
        '--de': HUECOS[antes.hueco],
        '--va': Number(ahora.cargado),
        '--iba': Number(antes.cargado),
      })}
      {...pieza(`registros-${de}`)}
    >
      <span>registros de {NOMBRE[de]}</span>
    </p>
  );
}

// — El procesador —————————————————————————————————————————————————————————————————————————————————————

function Reloj({ estado, pieza }: Omit<Parte, 'relacion'>) {
  const { configuracion, faltan, sinAtender } = estado;
  const suena = sinAtender || faltan === 0;
  return (
    <span className="tres__reloj" data-suena={si(suena)} {...pieza('procesador/reloj')}>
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
              <i key={lugar} data-queda={si(lugar < faltan)} />
            ))}
          <span data-valor>{sinAtender ? 'suena' : (faltan ?? 'parado')}</span>
        </>
      ) : (
        <span data-valor>sin reloj</span>
      )}
    </span>
  );
}

function Interrupciones({ estado, pieza }: Omit<Parte, 'relacion'>) {
  const { interrupciones, teclaPendiente } = estado;
  return (
    <span className="tres__avisos" {...pieza('procesador/interrupciones')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.4 12C4.6 10.8 4.6 9.4 4.7 7.6 4.9 5 6 3.6 8 3.6S11.1 5 11.3 7.6C11.4 9.4 11.4 10.8 12.6 12ZM6.8 13.6C7.3 14.5 8.7 14.5 9.2 13.6" />
        {!interrupciones && <path d="M2 2 14 14.6" />}
      </svg>
      <span data-valor>{interrupciones ? 'oye' : teclaPendiente ? 'tecla' : 'no oye'}</span>
    </span>
  );
}

function Procesador({ estado, anterior, pieza, relacion }: Parte & Pick<Props, 'anterior'>) {
  return (
    <div
      className="tres__procesador"
      data-en={estado.quien}
      style={con({ '--en': HUECOS[estado.quien], '--de': HUECOS[(anterior ?? estado).quien] })}
      {...pieza('procesador')}
    >
      <small>procesador</small>
      <span className="tres__nivel" {...pieza('procesador/nivel')}>
        nivel <b data-valor>{estado.nivel}</b>
      </span>
      <svg className="tres__hilos" viewBox="0 0 10 48" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 24C5 24 4 36 9 36" {...relacion('procesador/nivel', 'procesador/interrupciones')} />
        <path d="M9 31C4 28 4 18 9 13" {...relacion('procesador/interrupciones', 'procesador/reloj')} />
      </svg>
      <Reloj estado={estado} pieza={pieza} />
      <Interrupciones estado={estado} pieza={pieza} />
    </div>
  );
}

// — El muro y el núcleo ———————————————————————————————————————————————————————————————————————————————

/** Lo que separa los dos niveles. Se cruza por donde apuntó el núcleo o, si nadie lo impide, por cualquier sitio. */
function Muro({ estado, pieza, abierta }: Omit<Parte, 'relacion'> & { readonly abierta: Puerta | null }) {
  const { modos, puertas } = estado.configuracion;
  const cerrado = modos && puertas;
  const puertaCon = (puerta: Puerta) => (
    <span key={puerta} className="tres__puerta" data-abierta={si(puerta === abierta)}>
      {puerta}
    </span>
  );
  return (
    <div className="tres__muro" {...pieza('nucleo/puertas')}>
      <span className="tres__tramo">
        <small>
          {modos ? 'nivel 3' : 'todo es'}
          <br />
          nivel 0
        </small>
        {(['reloj', 'errores'] as const).map(puertaCon)}
      </span>
      <span className="tres__tramo">
        <span className="tres__brecha" data-cerrada={si(cerrado)} data-abierta={si(abierta === 'libre')}>
          {cerrado ? (
            'cerrado'
          ) : (
            <span>
              por donde
              <br />
              sea
            </span>
          )}
        </span>
        {puertaCon('teclado')}
      </span>
    </div>
  );
}

const Renglones = ({ de, tarea }: { readonly de: readonly Renglon[]; readonly tarea: string | null }) => (
  <ol>
    {de.map((renglon) => (
      <li key={renglon.texto} data-sigue={si(tarea !== null && renglon.tarea === tarea)}>
        {renglon.texto}
      </li>
    ))}
  </ol>
);

/** El núcleo está parado mientras corre un programa. En una rutina suya puede estar corriendo A. */
function comoEstaElNucleo({ quien, tarea }: Parte['estado']): string {
  if (quien !== 'nucleo') return 'parado';
  if (tarea === 'rutina') return 'en rutina';
  return tarea === 'salir-de-la-rutina' ? 'volviendo' : 'corriendo';
}

function Nucleo({ estado, pieza, relacion }: Parte) {
  const { quien, tarea, turno, configuracion, colado } = estado;
  const ahora = quien === 'nucleo' ? tarea : null;
  return (
    <div className="tres__abajo" data-como={quien === 'nucleo' ? 'corriendo' : 'parado'}>
      <div className="tres__nucleo" {...pieza('nucleo')}>
        <p>
          <strong>Núcleo</strong> <span data-valor>{comoEstaElNucleo(estado)}</span>
        </p>
        <Renglones de={renglonesDelNucleo(estado)} tarea={ahora} />
      </div>
      <p className="tres__turno" {...pieza('nucleo/turno')}>
        turno de <b data-valor>{turno === null ? 'nadie' : NOMBRE[turno]}</b>
        <br />
        {configuracion.turno === 'alternos' ? 'una vez cada uno' : 'siempre para A'}
      </p>
      <div className="tres__rutina" data-colado={si(colado)} {...pieza('nucleo/rutinas')}>
        <p>una rutina</p>
        <Renglones de={renglonesDeLaRutina(estado)} tarea={ahora} />
      </div>
      {/* Con las puertas fijas se llega a la primera línea. Sin ellas, a la que se quiera. */}
      <i
        className="tres__entrada"
        data-libre={si(!configuracion.puertas)}
        {...relacion('nucleo/puertas', 'nucleo/rutinas')}
      />
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza, relacion, sucesos }: Props) {
  const [suceso] = sucesos;
  const comun = { estado, pieza, relacion };
  return (
    <Dibujo paso={paso} mira="[data-sigue]">
      <div className="tres" style={con({ '--este-paso': paso })}>
        {PROGRAMAS.map((de) => (
          <UnPrograma key={de} de={de} {...comun} />
        ))}
        <Muro estado={estado} pieza={pieza} abierta={suceso === undefined ? null : puertaDe(suceso.que)} />
        <Nucleo {...comun} />
        {PROGRAMAS.map(
          (de) => !estado[de].cerrado && <Hueco key={de} de={de} estado={estado} relacion={relacion} />,
        )}
        <Hueco de="nucleo" estado={estado} relacion={relacion} />
        <Procesador {...comun} anterior={anterior} />
        {PROGRAMAS.map(
          (de) =>
            !estado[de].cerrado && (
              <Registros key={de} de={de} estado={estado} anterior={anterior} pieza={pieza} />
            ),
        )}
      </div>
    </Dibujo>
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
    // En los demás no va nada de un sitio a otro, o lo que se mueve es la ficha.
    case 'apunta-las-puertas':
    case 'pone-el-reloj':
    case 'guarda':
    case 'suelta':
    case 'sale-de-la-rutina':
    case 'cierra':
    case 'llega-la-tecla':
    case 'nadie-oye-el-reloj':
    case 'nadie-oye-la-tecla':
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
