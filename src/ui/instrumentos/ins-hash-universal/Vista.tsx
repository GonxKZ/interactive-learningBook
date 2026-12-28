/**
 * Un tablero con las 42 funciones de la familia, una por cuadro. En cada uno están las casillas a las que van las dos
 * claves, y si son la misma el cuadro va en negro. Al cambiar de claves los cuadros negros se mueven, y en el cuaderno de
 * arriba se ve que siempre son los mismos.
 */
import {
  CASILLAS,
  casillaDe,
  chocan,
  cuantasChocan,
  FACTORES,
  FUNCIONES,
  PRIMO,
  SUMANDOS,
} from '#dominio/instrumentos/ins-hash-universal/familia.ts';
import type { Funcion, Pareja } from '#dominio/instrumentos/ins-hash-universal/familia.ts';
import { mesaDeLaFamilia } from '#dominio/instrumentos/ins-hash-universal/instrumento.ts';
import { APUNTADAS, laDeAhora } from '#dominio/instrumentos/ins-hash-universal/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-hash-universal/motor.ts';
import { deFila, deFuncion, dePareja } from '#dominio/instrumentos/ins-hash-universal/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { useUltimoTocado } from '../comun/tocado.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeLaFamilia>;

const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

/** Las parejas que se han probado, cada una en su columna. */
const Cuaderno = ({ estado: { probadas }, pieza }: Pick<Props, 'estado' | 'pieza'>) => {
  const medidas: Medidas = { '--apuntadas': APUNTADAS };
  return (
    <div className="familia__cuaderno" style={medidas}>
      <span className="familia__renglones">
        <small>claves</small>
        <small>chocan en</small>
        <small>con a = 1</small>
      </span>
      {probadas.map((pareja, lugar) => (
        <span
          key={dePareja(lugar)}
          className="familia__pareja"
          data-ahora={si(lugar === probadas.length - 1)}
          {...pieza(dePareja(lugar))}
        >
          <b>{pareja.join(' y ')}</b>
          <b data-valor>{cuantasChocan(pareja)}</b>
          <i>{cuantasChocan(pareja, [1])}</i>
        </span>
      ))}
    </div>
  );
};

function Tablero({
  pareja,
  marcada,
  pieza,
}: Pick<Props, 'pieza'> & { readonly pareja: Pareja; readonly marcada: string | undefined }) {
  const [una, otra] = pareja;
  return (
    <div className="familia__tablero">
      <div className="familia__cabecera" aria-hidden>
        <small>b</small>
        {SUMANDOS.map((b) => (
          <small key={b}>{b}</small>
        ))}
      </div>
      {FACTORES.map((a) => (
        <div key={a} className="familia__fila" data-a={a} {...pieza(deFila(a))}>
          <small>
            <span>a = </span>
            {a}
          </small>
          {SUMANDOS.map((b) => {
            const funcion = { a, b };
            return (
              <span
                key={b}
                className="familia__funcion"
                data-chocan={si(chocan(funcion, pareja))}
                data-marcada={si(marcada === deFuncion(funcion))}
                {...pieza(deFuncion(funcion))}
              >
                <b data-valor>
                  {casillaDe(funcion, una)}
                  {casillaDe(funcion, otra)}
                </b>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Adónde manda todas las claves la última función que se ha tocado. */
const Reparto = ({ funcion, pareja }: { readonly funcion: Funcion; readonly pareja: Pareja }) => (
  <div className="familia__reparto">
    <p>
      h(k) = ({funcion.a}·k + {funcion.b}) mod {PRIMO} mod {CASILLAS}
    </p>
    <div>
      <small>
        <i>k</i>
        <i>h</i>
      </small>
      {SUMANDOS.map((clave) => (
        <span key={clave} data-casilla={casillaDe(funcion, clave)} data-suya={si(pareja.includes(clave))}>
          <i>{clave}</i>
          <b>{casillaDe(funcion, clave)}</b>
        </span>
      ))}
    </div>
  </div>
);

const TOCABLES = FUNCIONES.map((funcion) => ({ nombre: deFuncion(funcion), piezas: [deFuncion(funcion)] }));
const LA_PRIMERA: Funcion = { a: 1, b: 0 };
const DEL_TABLERO: Medidas = { '--columnas': SUMANDOS.length, '--filas': FACTORES.length };

function Vista({ estado, paso, pieza }: Props) {
  const pareja = laDeAhora(estado);
  const marcada = useUltimoTocado(TOCABLES, pieza);
  const funcion = FUNCIONES.find((una) => deFuncion(una) === marcada) ?? LA_PRIMERA;
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <div className="familia" style={DEL_TABLERO}>
        <Cuaderno estado={estado} pieza={pieza} />
        <Tablero pareja={pareja} marcada={marcada} pieza={pieza} />
        <Reparto funcion={funcion} pareja={pareja} />
      </div>
    </Dibujo>
  );
}

/** Cambia una de las dos claves. Si coincide con la otra, se intercambian. */
function conOtraClave({ parejas }: Configuracion, cual: 0 | 1, valor: number): Configuracion {
  const [[una, otra], ...resto] = parejas;
  const nueva: Pareja =
    cual === 0 ? [valor, valor === otra ? una : otra] : [valor === una ? otra : una, valor];
  return { parejas: [nueva, ...resto] };
}

const ajustes: readonly Ajuste<Configuracion>[] = ([0, 1] as const).map((cual) => ({
  clase: 'numero',
  id: cual === 0 ? 'una' : 'otra',
  rotulo: cual === 0 ? 'Una clave' : 'La otra',
  minimo: 0,
  maximo: PRIMO - 1,
  leer: ({ parejas: [pareja] }) => pareja[cual],
  poner: (configuracion, valor) => conOtraClave(configuracion, cual, valor),
}));

export default registrarVista(mesaDeLaFamilia, { Vista, ajustes, ajustables: ['dos-claves'] });
