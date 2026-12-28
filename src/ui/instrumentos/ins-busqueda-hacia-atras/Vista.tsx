/**
 * Un telar. A la derecha está la columna L y a la izquierda, la F. Por cada letra del patrón, las que son como ella tienden
 * un hilo de su fila de L a la suya de F. Los hilos no se cruzan nunca, así que las filas que quedan van siempre seguidas.
 */
import { FIN } from '#dominio/instrumentos/ins-busqueda-hacia-atras/indice.ts';
import { mesaDelTelar } from '#dominio/instrumentos/ins-busqueda-hacia-atras/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-busqueda-hacia-atras/motor.ts';
import { enFilas } from '#dominio/instrumentos/ins-busqueda-hacia-atras/palabras.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { hilo, miradas, numeradas, saltosDe } from './telar.ts';

type Props = PropsDeVista<typeof mesaDelTelar>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — El patrón ———————————————————————————————————————————————————————————————————————————————————

/** Se lee de derecha a izquierda: lo leído queda a la derecha y la que toca va marcada. */
const Patron = ({ estado: { patron, leidas, desde, hasta }, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="telar__patron" {...pieza('patron')}>
    {Array.from(patron).map((letra, lugar) => {
      const desdeElFinal = patron.length - 1 - lugar;
      return (
        <b
          key={lugar}
          data-leida={si(desdeElFinal < leidas)}
          data-toca={si(desdeElFinal === leidas && desde < hasta)}
        >
          {letra}
        </b>
      );
    })}
  </div>
);

// — Las columnas ————————————————————————————————————————————————————————————————————————————————

function Columna({
  cual,
  letras,
  tocadas,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly cual: 'efe' | 'ele';
  readonly letras: readonly string[];
  /** Las filas de las que sale o a las que llega algún hilo. */
  readonly tocadas: readonly number[];
}) {
  return (
    <div className="telar__columna" data-cual={cual} {...pieza(cual)}>
      <small>{cual === 'efe' ? 'F' : 'L'}</small>
      {numeradas(letras).map(({ letra, cual: numero }, fila) => (
        <span key={fila} data-tocada={si(tocadas.includes(fila))}>
          <b>{letra}</b>
          {letra !== FIN && <sub>{numero}</sub>}
        </span>
      ))}
    </div>
  );
}

/** Una banda por las filas que cuentan, del lado que se diga. */
function Banda({
  clase,
  desde,
  hasta,
}: {
  readonly clase: string;
  readonly desde: number;
  readonly hasta: number;
}) {
  const medidas: Medidas = { '--desde': desde, '--cuantas': hasta - desde };
  return <i className={`telar__banda telar__${clase}`} style={medidas} aria-hidden />;
}

function Telar({
  estado,
  anterior,
  sucesos,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza'>) {
  const { indice, desde, hasta } = estado;
  const saltos = saltosDe(sucesos);
  const antes = miradas(anterior);
  return (
    <div className="telar__marco">
      {desde < hasta && <Banda clase="ahora" desde={desde} hasta={hasta} />}
      {antes !== null && <Banda clase="miradas" desde={antes[0]} hasta={antes[1]} />}
      <div className="telar__filas" aria-hidden>
        <small> </small>
        {indice.ultima.map((_, fila) => (
          <span key={fila}>{fila}</span>
        ))}
      </div>
      <Columna cual="efe" letras={indice.primera} tocadas={saltos.map(({ a }) => a)} pieza={pieza} />
      <div className="telar__hilos">
        <svg viewBox={`0 0 1 ${indice.ultima.length}`} preserveAspectRatio="none" aria-hidden="true">
          {saltos.map((salto) => (
            <path key={salto.de} d={hilo(salto)} />
          ))}
        </svg>
        {saltos.map(({ de, a }) => {
          const suSitio: Medidas = { '--fila': a };
          return <i key={de} style={suSitio} />;
        })}
      </div>
      <Columna cual="ele" letras={indice.ultima} tocadas={saltos.map(({ de }) => de)} pieza={pieza} />
    </div>
  );
}

function Quedan({ estado: { patron, leidas, desde, hasta }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const trozo = patron.slice(patron.length - leidas);
  return (
    <p className="telar__quedan">
      <span {...pieza('quedan')}>
        {leidas === 0 ? 'Todavía valen las ' : `Empiezan por «${trozo}»: `}
        <b data-valor>{desde >= hasta ? 'ninguna' : enFilas(hasta - desde)}</b>
      </span>
    </p>
  );
}

function Vista({ estado, anterior, sucesos, paso, pieza }: Props) {
  const medidas: Medidas = { '--cuantas-filas': estado.indice.ultima.length };
  return (
    <Dibujo paso={paso}>
      <div className="telar" style={medidas}>
        <Patron estado={estado} pieza={pieza} />
        <Telar estado={estado} anterior={anterior} sucesos={sucesos} pieza={pieza} />
        <Quedan estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'lee') return [];
    const pregunta: Viaje = { desde: 'patron', hacia: 'ele', que: suceso.letra, tramo: [0, 0.4] };
    return suceso.saltos.length === 0
      ? [pregunta]
      : [
          pregunta,
          { desde: 'ele', hacia: 'efe', que: `${suceso.saltos.length}×${suceso.letra}`, tramo: [0.4, 1] },
        ];
  });

// — Lo que se puede escribir ————————————————————————————————————————————————————————————————————————

const LETRAS_DEL_TEXTO = 12;
const LETRAS_DEL_PATRON = 8;

/** Minúsculas, que en el orden de los códigos van todas detrás del `$`. */
function revisar(valor: string, tope: number, que: string): string | null {
  if (valor.length === 0) return `Falta ${que}.`;
  if (!/^[a-z]+$/u.test(valor)) return 'Solo valen minúsculas de la a a la z, sin eñes ni tildes.';
  return valor.length > tope ? `Caben ${tope} letras.` : null;
}

const campo = (id: 'texto' | 'patron', rotulo: string, tope: number, que: string): Ajuste<Configuracion> => ({
  ...{ clase: 'texto', id, rotulo, renglones: 1 },
  leer: (configuracion) => configuracion[id],
  poner: (configuracion, valor) => {
    const error = revisar(valor.trim(), tope, que);
    return error === null ? { ...configuracion, [id]: valor.trim() } : { error };
  },
});

export default registrarVista(mesaDelTelar, {
  Vista,
  viajes,
  ajustables: [LIBRE],
  ajustes: [
    campo('texto', 'El texto', LETRAS_DEL_TEXTO, 'el texto'),
    campo('patron', 'El patrón', LETRAS_DEL_PATRON, 'el patrón'),
  ],
});
