/**
 * Lo que se lleva sumado, en una columna por total, y lo que se equivoca. A la izquierda de las columnas está el salto
 * que hay de un `float` al siguiente a cada altura: cuanto más sube un total, más se pierde de cada número. La lista es
 * la base de la curva, y se va gastando de izquierda a derecha.
 */
import type { CSSProperties } from 'react';
import { mesaDeLaMismaSuma } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/instrumento.ts';
import {
  enHexadecimal,
  errorDe,
  MANERAS,
  resultadoDe,
} from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/lectura.ts';
import type { Manera } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/lectura.ts';
import {
  conSigno,
  numero,
  sinRedondear,
} from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/piezas.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { alturaDe, columnasDe, escalaDe, escalonesDe, seDibuja, trazoDe } from './geometria.ts';
import type { Escala } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeLaMismaSuma>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
const medidas = (numeros: Readonly<Record<`--${string}`, number>>): Medidas => numeros;

const conTresDecimales = escritor({ maximumFractionDigits: 3 });

/* — Los totales ———————————————————————————————————————————————————————————— */

const HAY: Readonly<Record<Manera, string>> = {
  'en-orden': 'Un solo total',
  carriles: 'Un total por carril',
  trozos: 'Un total por trozo',
  parejas: 'Grupos, en millones de números',
};
/** Con dieciséis, cada columna es más estrecha que un dedo: se tocan todas a la vez. */
const SE_TOCA_CADA_UNA: Readonly<Record<Manera, boolean>> = {
  'en-orden': true,
  carriles: false,
  trozos: true,
  parejas: true,
};

function Totales({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { manera, cuantos } = estado;
  const antes = anterior?.manera === manera ? columnasDe(anterior) : [];
  const columnas = columnasDe(estado);
  const escalones = escalonesDe(cuantos);
  return (
    <div className="mismas-totales" {...pieza('totales')}>
      <p className="mismas-titulo">
        <i>salto</i>
        <b>{HAY[manera]}</b>
        <small>
          salto: de un <code>float</code> al siguiente
        </small>
      </p>
      <div
        className="mismas-plano"
        data-juntas={SE_TOCA_CADA_UNA[manera] ? undefined : ''}
        style={medidas({
          '--cuantas': columnas.length,
          ...Object.fromEntries(escalones.map(({ bajo }, i) => [`--escalon-${String(i + 1)}`, bajo])),
        })}
      >
        {escalones.map(({ salto, bajo, alto }) => (
          <span key={salto} className="mismas-escalon" style={medidas({ '--bajo': bajo, '--alto': alto })}>
            <i>{conTresDecimales(salto)}</i>
          </span>
        ))}
        {columnas.map(({ cual, rotulo, alto }, lugar) => (
          <span
            key={cual}
            className="mismas-columna"
            style={medidas({ '--antes': antes[lugar]?.alto ?? 0, '--ahora': alto })}
            {...(SE_TOCA_CADA_UNA[manera] ? pieza(`total-${String(cual)}`) : {})}
          >
            <i />
            <span>{rotulo}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* — El error y la lista —————————————————————————————————————————————————————— */

function ErrorDibujado({
  estado,
  anterior,
  pieza,
  escala,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & { readonly escala: Escala }) {
  const { historia, cuantos } = estado;
  const trazo = trazoDe(historia, cuantos, escala);
  const cero = 100 - 100 * alturaDe(0, escala);
  const linea = trazo.map(({ x, y }) => `${String(100 * x)} ${String(100 - 100 * y)}`).join('L');
  const error = errorDe(estado);
  return (
    <div className="mismas-error" {...pieza('error')}>
      <p className="mismas-titulo">
        <b>El error</b> <strong data-valor>{conSigno(error)}</strong>
      </p>
      <div
        className="mismas-curva"
        style={medidas({
          '--antes': alturaDe(anterior === null ? 0 : errorDe(anterior), escala),
          '--ahora': alturaDe(error, escala),
        })}
      >
        {escala.rayas.map((raya) => (
          <span
            key={raya}
            className="mismas-raya"
            data-cero={raya === 0 ? '' : undefined}
            style={medidas({ '--alto': alturaDe(raya, escala) })}
          >
            {raya === 0 ? '0' : conSigno(raya)}
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="mismas-relleno" d={`M0 ${String(cero)}L${linea}V${String(cero)}Z`} />
          <path className="mismas-linea" d={`M${linea}`} />
        </svg>
        <i className="mismas-punta" />
      </div>
    </div>
  );
}

const Lista = ({ estado: { sumados, cuantos }, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="mismas-lista" {...pieza('lista')}>
    <i />
    <p>
      <b data-valor>{numero(sumados)}</b> <span>de {numero(cuantos)} números</span>
    </p>
  </div>
);

/* — Todo junto —————————————————————————————————————————————————————————————— */

const escalas = (escena: string, manera: Manera): Escala => {
  const suya = mesaDeLaMismaSuma.escenarios.find(({ id }) => id === escena);
  return suya?.comparar === undefined
    ? escalaDe([manera])
    : escalaDe([suya.configuracion.manera, suya.comparar.configuracion.manera]);
};

function Vista({ estado, anterior, escena, paso, pieza }: Props) {
  const { sumados, cuantos, exacta, manera } = estado;
  const resultado = resultadoDe(estado);
  return (
    <div
      className="mismas banco__desliza"
      style={medidas({
        '--este-paso': paso,
        '--gastada-antes': (anterior?.sumados ?? sumados) / cuantos,
        '--gastada': sumados / cuantos,
      })}
    >
      <Totales estado={estado} anterior={anterior} pieza={pieza} />
      <p className="mismas-dato" {...pieza('resultado')}>
        <span>El resultado</span> <b data-valor>{numero(resultado)}</b>{' '}
        <code>{enHexadecimal(resultado)}</code>
      </p>
      <p className="mismas-dato" {...pieza('exacta')}>
        <span>La suma exacta</span> <b data-valor>{sinRedondear(exacta)}</b>
      </p>
      <ErrorDibujado estado={estado} anterior={anterior} pieza={pieza} escala={escalas(escena, manera)} />
      <Lista estado={estado} pieza={pieza} />
    </div>
  );
}

const ROTULOS: Readonly<Record<Manera, string>> = {
  'en-orden': 'En orden',
  carriles: '16 carriles',
  trozos: '8 trozos',
  parejas: 'Por parejas',
};

export default registrarVista(mesaDeLaMismaSuma, {
  Vista,
  guardadaEn: (id, estado) => {
    const cual = /^total-(\d+)$/u.exec(id)?.[1];
    if (cual === undefined) return null;
    return SE_TOCA_CADA_UNA[estado.manera] && seDibuja(estado, Number(cual)) ? null : 'totales';
  },
  ajustes: [
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'Cómo se suma',
      opciones: MANERAS.map((valor) => ({ valor, rotulo: ROTULOS[valor] })),
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => ({
        ...configuracion,
        manera: MANERAS.find((manera) => manera === valor) ?? configuracion.manera,
      }),
    },
  ],
});
