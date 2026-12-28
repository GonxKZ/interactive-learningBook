/**
 * Arriba, el programa. Debajo, el tiempo va de izquierda a derecha y cada columna es un momento: el faro nace, se declara
 * `f`, se acaba la línea, se mira por `f` y se cierra la llave. Hay dos barras, la del faro y la de `f`. En un bucle, la
 * segunda es la de la referencia que guarda él.
 *
 * De `f` sube una flecha a lo que lleva. Si el faro se ha apagado antes, llega a donde ya no hay nada, y ese trozo de la
 * barra de `f` va rayado. Si `f` es el propio faro, no hay flecha.
 */
import { FORMAS } from '#dominio/instrumentos/ins-vida-del-temporal/estado.ts';
import type { Configuracion, Forma, Momento } from '#dominio/instrumentos/ins-vida-del-temporal/estado.ts';
import { mesaDelTemporal } from '#dominio/instrumentos/ins-vida-del-temporal/instrumento.ts';
import { lineasDe } from '#dominio/instrumentos/ins-vida-del-temporal/piezas.ts';
import { EDICIONES, idDeLinea, lineaDe } from '#dominio/instrumentos/ins-vida-del-temporal/textos.ts';
import {
  apagado,
  comoEstaF,
  encendido,
  momentosDe,
  ultimoMomento,
} from '#dominio/instrumentos/ins-vida-del-temporal/vidas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { barrasDe } from './barras.ts';
import type { Barra } from './barras.ts';

type Props = PropsDeVista<typeof mesaDelTemporal>;

const Faro = ({ luce }: { readonly luce: boolean }) => (
  <svg className="vida__faro" data-luce={luce ? '' : undefined} viewBox="0 0 48 42" aria-hidden>
    {luce && <path className="vida__luz" d="M19 12L1 4v16ZM29 12l18-8v16Z" />}
    <path d="M20.5 16h7l3 23h-13ZM19.6 23h8.8M18.6 31h10.8" />
    <path className="vida__linterna" d="M20.5 8h7v8h-7Z" />
    <path d="M19 8h10l-5-5ZM14 39h20" />
  </svg>
);

// — El programa ——————————————————————————————————————————————————————————————————————————————————

function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const ultimo = ultimoMomento(estado);
  const actual = ultimo === null ? null : lineaDe(ultimo);
  return (
    <div className="vida__programa" {...pieza('programa')}>
      {lineasDe(estado).map(({ id, codigo }) => (
        <code
          key={id}
          className="vida__linea"
          data-dentro={id === 'mirar' && estado.forma === 'bucle' ? '' : undefined}
          data-ahora={id === actual ? '' : undefined}
          {...pieza(idDeLinea(id))}
        >
          {codigo}
        </code>
      ))}
    </div>
  );
}

// — El tiempo ————————————————————————————————————————————————————————————————————————————————————

function rotuloDe(momento: Momento, forma: Forma): string {
  const enBucle = forma === 'bucle';
  return {
    nacer: 'nace',
    ligar: enBucle ? 'liga' : 'f',
    acabar: enBucle ? ')' : ';',
    mirar: 'mirar',
    cerrar: '}',
  }[momento];
}

/** Las columnas de los momentos van detrás de la de los nombres. */
const enColumna = (momento: number): string => String(momento + 2);

function BarraDibujada({
  barra,
  de,
}: {
  readonly barra: Barra | null;
  readonly de: 'faro' | 'f' | 'cuelga';
}) {
  if (barra === null) return null;
  const { desde, hasta, cerrada } = barra;
  const medidas: Medidas = {
    gridColumn: `${enColumna(desde)} / ${enColumna(hasta + 1)}`,
    '--cuantas': hasta - desde + 1,
  };
  return (
    <i
      className="vida__barra"
      style={medidas}
      data-de={de}
      data-cerrada={cerrada ? '' : undefined}
      aria-hidden
    />
  );
}

const DICE_DE_F = {
  'no-hay': 'nada',
  'por-hacer': 'aún no',
  'es-el-faro': 'es el faro',
  ligada: 'ligada',
  colgando: 'cuelga',
  acabada: 'acabada',
} as const;

function Tiempo({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const momentos = momentosDe(estado);
  const { faro, f, cuelga } = barrasDe(estado);
  const como = comoEstaF(estado);
  const lleva = como === 'ligada' || como === 'colgando';
  const luce = encendido(estado);
  const medidas: Medidas = { '--momentos': momentos.length };
  const ahora: Medidas = { gridColumn: enColumna(estado.pasados - 1) };
  return (
    <div className="vida__tiempo" style={medidas}>
      {estado.pasados > 0 && <i className="vida__ahora" style={ahora} aria-hidden />}
      {momentos.map((momento, i) => {
        const sitio: Medidas = { gridColumn: enColumna(i) };
        return (
          <small key={momento} className="vida__momento" style={sitio}>
            {rotuloDe(momento, estado.forma)}
          </small>
        );
      })}
      <div className="vida__fila" data-de="faro" {...pieza('faro')}>
        <span className="vida__nombre">
          <Faro luce={luce} />
          <b data-valor>{luce ? 'encendido' : apagado(estado) ? 'apagado' : 'sin luz'}</b>
        </span>
        <BarraDibujada barra={faro} de="faro" />
      </div>
      {lleva && (
        <i
          className="vida__lleva"
          style={ahora}
          data-cuelga={como === 'colgando' ? '' : undefined}
          aria-hidden
          {...relacion('f', 'faro')}
        />
      )}
      <div className="vida__fila" data-de="f" {...pieza('f')}>
        <span className="vida__nombre">
          {estado.forma === 'bucle' ? <span>bucle</span> : <code>f</code>}
          <b data-valor>{DICE_DE_F[como]}</b>
        </span>
        <BarraDibujada barra={f} de="f" />
        <BarraDibujada barra={cuelga} de="cuelga" />
      </div>
    </div>
  );
}

/** La línea entera se ve en el programa. Aquí, en qué se distingue de las demás. */
const COMO_SE_GUARDA: Readonly<Record<Forma, string>> = {
  suelto: 'en nada',
  directa: 'en una referencia',
  campo: 'solo un miembro',
  funcion: 'a través de una función',
  llaves: 'con llaves',
  parentesis: 'con paréntesis',
  new: 'con `new`',
  valor: 'por valor',
  bucle: 'en un bucle',
};

const Vista = ({ estado, pieza, relacion, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-ahora]">
    <Programa estado={estado} pieza={pieza} />
    <Tiempo estado={estado} pieza={pieza} relacion={relacion} />
  </Dibujo>
);

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'forma',
    rotulo: 'Se guarda',
    opciones: FORMAS.map((valor) => ({ valor, rotulo: COMO_SE_GUARDA[valor] })),
    leer: ({ forma }) => forma,
    poner: (configuracion, valor) => ({
      ...configuracion,
      forma: FORMAS.find((una) => una === valor) ?? configuracion.forma,
    }),
  },
  {
    clase: 'elegir',
    id: 'edicion',
    rotulo: 'Se compila como',
    opciones: [
      { valor: 'cpp20', rotulo: EDICIONES.cpp20 },
      { valor: 'cpp23', rotulo: EDICIONES.cpp23 },
    ],
    leer: ({ edicion }) => edicion,
    poner: (configuracion, valor) => ({ ...configuracion, edicion: valor === 'cpp20' ? 'cpp20' : 'cpp23' }),
  },
];

export default registrarVista(mesaDelTemporal, { Vista, ajustes, ajustables: ['nueve-maneras'] });
