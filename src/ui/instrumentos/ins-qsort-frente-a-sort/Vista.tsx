/**
 * Arriba, las ocho notas y el sitio aparte. Dos corchetes, `a` y `b`, abarcan las casillas que lee la función por cada
 * dirección, que son dos si las toma por `double`.
 *
 * Debajo, dónde se compara. `qsort` y tu función son dos casas, y por el camino van dos direcciones y vuelve la respuesta.
 * En `std::sort` hay una sola casa, y la comparación está dentro.
 */
import { MANERAS, NOMBRES_DE_LISTA } from '#dominio/instrumentos/ins-qsort-frente-a-sort/estado.ts';
import type { Configuracion, Manera, Pareja } from '#dominio/instrumentos/ins-qsort-frente-a-sort/estado.ts';
import { fotoDe } from '#dominio/instrumentos/ins-qsort-frente-a-sort/foto.ts';
import type { Foto } from '#dominio/instrumentos/ins-qsort-frente-a-sort/foto.ts';
import { mesaDeNotas } from '#dominio/instrumentos/ins-qsort-frente-a-sort/instrumento.ts';
import { idDeNota } from '#dominio/instrumentos/ins-qsort-frente-a-sort/piezas.ts';
import { acierta, COMO_LLEGAN, loQueLee } from '#dominio/instrumentos/ins-qsort-frente-a-sort/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeNotas>;
type Partes = Pick<Props, 'pieza'> & { readonly manera: Manera; readonly foto: Foto };

// — Las notas ————————————————————————————————————————————————————————————————————————————————————

/** Las casillas que se leen por una dirección. */
function Corchete({
  sitio,
  letra,
  manera,
}: {
  readonly sitio: Pareja['uno'];
  readonly letra: 'a' | 'b';
  readonly manera: Manera;
}) {
  if (sitio === 'fuera') return null;
  const medidas: Medidas = { gridColumn: `${sitio + 1} / span ${manera === 'qsort-double' ? 2 : 1}` };
  return (
    <i className="notas__corchete" data-letra={letra} style={medidas} aria-hidden>
      {letra}
    </i>
  );
}

function Notas({ manera, foto: { array, aparte, pareja }, pieza }: Partes) {
  const seLee = (lugar: Pareja['uno']): '' | undefined =>
    pareja !== null && (pareja.uno === lugar || pareja.otro === lugar) ? '' : undefined;
  return (
    <div className="notas__filas" data-detras={manera === 'qsort-double' ? '' : undefined}>
      <div className="notas__fila" {...pieza('array')}>
        {array.map((nota, i) => (
          <span
            key={i}
            className="notas__nota"
            data-hueco={nota === null ? '' : undefined}
            data-lee={seLee(i)}
            {...pieza(idDeNota(i))}
          >
            <b data-valor>{nota ?? '\u00A0'}</b>
          </span>
        ))}
        {manera === 'qsort-double' && (
          <span className="notas__detras" aria-hidden>
            0
          </span>
        )}
      </div>
      <div className="notas__corchetes">
        {pareja !== null && (
          <>
            <Corchete sitio={pareja.uno} letra="a" manera={manera} />
            <Corchete sitio={pareja.otro} letra="b" manera={manera} />
          </>
        )}
      </div>
      <div className="notas__fila" data-aparte {...pieza('aparte')}>
        {aparte.map((nota, i) => (
          <span
            key={i}
            className="notas__nota"
            data-hueco={nota === null ? '' : undefined}
            data-lee={nota === null ? undefined : seLee('fuera')}
          >
            {nota ?? '\u00A0'}
          </span>
        ))}
        <small>aparte</small>
      </div>
    </div>
  );
}

// — Dónde se compara —————————————————————————————————————————————————————————————————————————————

const respuestaDe = (pareja: Pareja | null): string =>
  pareja === null ? '\u00A0' : `va antes el ${pareja.antes}`;

function Dentro({ manera, foto: { pareja }, pieza }: Partes) {
  const [a, b] = pareja === null ? ['a', 'b'] : loQueLee(manera, pareja);
  return (
    <div className="notas__casa" data-entera>
      <code>std::sort</code>
      <small>fabricada para estas notas</small>
      <div className="notas__casa" data-funcion {...pieza('funcion')}>
        <code data-valor>
          {a} &lt; {b}
        </code>
        <small>{respuestaDe(pareja)}</small>
      </div>
    </div>
  );
}

function Fuera({ manera, foto: { pareja }, pieza }: Partes) {
  const [a, b] = pareja === null ? ['\u00A0', '\u00A0'] : loQueLee(manera, pareja);
  return (
    <>
      <div className="notas__casa">
        <code>qsort</code>
        <small>compilada hace tiempo</small>
      </div>
      <div className="notas__camino" data-hay={pareja === null ? undefined : ''}>
        <small>{pareja === null ? '\u00A0' : 'dos direcciones'}</small>
        <i data-hacia="alla" aria-hidden />
        <i data-hacia="aqui" aria-hidden />
        <small data-mal={pareja === null || acierta(pareja) ? undefined : ''}>{respuestaDe(pareja)}</small>
      </div>
      <div className="notas__casa" data-funcion {...pieza('funcion')}>
        <small>tu función</small>
        <code data-valor>a: {a}</code>
        <code>b: {b}</code>
      </div>
    </>
  );
}

function Cuentas({ foto: { comparaciones, llamadas }, pieza }: Omit<Partes, 'manera'>) {
  return (
    <p className="notas__cuentas" {...pieza('cuentas')}>
      <b data-valor>
        {comparaciones} {comparaciones === 1 ? 'comparación' : 'comparaciones'}
      </b>
      <span>
        {llamadas === 0 ? 'ninguna llamada' : `${llamadas} ${llamadas === 1 ? 'llamada' : 'llamadas'}`}
      </span>
    </p>
  );
}

function Vista({ estado, pieza, paso }: Props) {
  const foto = fotoDe(estado);
  const { manera } = estado;
  return (
    <Dibujo paso={paso} mira="[data-funcion]">
      <div className="notas">
        <Notas manera={manera} foto={foto} pieza={pieza} />
        <div className="notas__donde">
          {manera === 'sort' ? (
            <Dentro manera={manera} foto={foto} pieza={pieza} />
          ) : (
            <Fuera manera={manera} foto={foto} pieza={pieza} />
          )}
        </div>
        <Cuentas foto={foto} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const SE_ELIGE: Readonly<Record<Manera, string>> = {
  qsort: '`qsort`, como `int`',
  'qsort-double': '`qsort`, como `double`',
  sort: '`std::sort`',
};

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'manera',
    rotulo: 'Ordena',
    opciones: MANERAS.map((valor) => ({ valor, rotulo: SE_ELIGE[valor] })),
    leer: ({ manera }) => manera,
    poner: (configuracion, valor) => ({
      ...configuracion,
      manera: MANERAS.find((una) => una === valor) ?? configuracion.manera,
    }),
  },
  {
    clase: 'elegir',
    id: 'lista',
    rotulo: 'Las notas llegan',
    opciones: NOMBRES_DE_LISTA.map((valor) => ({ valor, rotulo: COMO_LLEGAN[valor] })),
    leer: ({ lista }) => lista,
    poner: (configuracion, valor) => ({
      ...configuracion,
      lista: NOMBRES_DE_LISTA.find((una) => una === valor) ?? configuracion.lista,
    }),
  },
];

export default registrarVista(mesaDeNotas, { Vista, ajustes, ajustables: ['tus-notas'] });
