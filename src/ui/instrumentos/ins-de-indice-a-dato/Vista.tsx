/**
 * Los bloques puestos encima de la tabla, como baldosas. Lo que sobresale son hilos sin casilla. De la que se sigue salen
 * dos líneas hasta los bordes, con su columna y su fila, y debajo está la cuenta que lleva de esos dos números al bloque,
 * al hilo y al sitio de la memoria. En una lista, lo mismo con una sola fila.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLosIndices } from '#dominio/instrumentos/ins-de-indice-a-dato/instrumento.ts';
import {
  esLista,
  lugarDe,
  quienEscribe,
  repartoDe,
  trozosDe,
} from '#dominio/instrumentos/ins-de-indice-a-dato/motor.ts';
import type { Configuracion, Estado, Par } from '#dominio/instrumentos/ins-de-indice-a-dato/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';
import { ajustables, ajustes } from './ajustes.ts';
import { trazosDe } from './imagen.ts';

type Props = PropsDeVista<typeof mesaDeLosIndices>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

/** Con más columnas que estas no se distinguen las casillas, y en lugar de la cuadrícula va la imagen. */
const CON_CUADRICULA = 16;
/** Los bloques que se llaman con una letra, como en el ejemplo. */
const LETRAS = 26;

/** Lo que miden los bloques de la rejilla juntos, contando lo que se sale por los bordes. */
const cubren = ({ datos, bloque }: Configuracion): Par => [
  Math.ceil(datos[0] / bloque[0]) * bloque[0],
  Math.ceil(datos[1] / bloque[1]) * bloque[1],
];

const marcaDe = (numero: number, { orden, hechos }: Estado): Marca => {
  const turno = orden.indexOf(numero);
  if (turno >= hechos) return 'vacia';
  return turno === hechos - 1 ? 'activa' : 'usada';
};

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDeLosIndices.motor.examinar(estado, id)?.valor ?? '';

function Bloque({ estado, numero, pieza }: DeEstado & { readonly numero: number }) {
  const { configuracion, orden } = estado;
  const { bloque } = configuracion;
  const [columnas, filas] = cubren(configuracion);
  const [bx, by] = lugarDe(numero, configuracion);
  const { dentro } = repartoDe(numero, configuracion);
  const medidas: Medidas = {
    '--x': (bx * bloque[0]) / columnas,
    '--y': (by * bloque[1]) / filas,
    '--ancho': bloque[0] / columnas,
    '--alto': bloque[1] / filas,
    '--dentro-x': dentro[0] / bloque[0],
    '--dentro-y': dentro[1] / bloque[1],
  };
  const nombre = esLista(configuracion) ? String(numero) : String.fromCharCode(65 + numero);
  // Si solo toca una casilla, ahí va la marca de la que se sigue, y la letra no cabe.
  const conNombre =
    esLista(configuracion) ||
    (configuracion.datos[0] <= CON_CUADRICULA && orden.length <= LETRAS && dentro[0] * dentro[1] > 1);
  return (
    <span
      className="indices-bloque"
      data-marca={marcaDe(numero, estado)}
      style={medidas}
      {...pieza(`bloque/${String(numero)}`)}
    >
      <i className="formas-caja" data-marca={marcaDe(numero, estado)}>
        {conNombre && <b>{nombre}</b>}
      </i>
    </span>
  );
}

/** Lo que ya han pintado los bloques, cada punto con el tono que ha calculado su hilo. */
function Imagen({ estado: { configuracion, orden, hechos } }: Pick<Props, 'estado'>) {
  const [columnas, filas] = cubren(configuracion);
  const { bloque } = configuracion;
  const ultimo = orden[hechos - 1];
  const [bx, by] = ultimo === undefined ? [0, 0] : lugarDe(ultimo, configuracion);
  return (
    <svg className="indices-imagen" viewBox={`0 0 ${String(columnas)} ${String(filas)}`} aria-hidden>
      {orden.slice(0, hechos).map((numero) => (
        <g key={numero}>
          {trazosDe(numero, configuracion).map((trazo, tono) => (
            <path key={tono} data-tono={tono} d={trazo} />
          ))}
        </g>
      ))}
      {ultimo !== undefined && (
        <rect x={bx * bloque[0]} y={by * bloque[1]} width={bloque[0]} height={bloque[1]} />
      )}
    </svg>
  );
}

/** De la casilla a los dos bordes, donde están su columna y su fila. */
function Cruz({ configuracion, casilla: [x, y] }: { configuracion: Configuracion; casilla: Par }) {
  const [columnas, filas] = cubren(configuracion);
  const medidas: Medidas = { '--x': (x + 0.5) / columnas, '--y': (y + 0.5) / filas };
  return (
    <span className="indices-cruz" style={medidas} aria-hidden>
      <b>{x}</b>
      <b>{y}</b>
      <i />
    </span>
  );
}

function Tabla({ estado, pieza }: DeEstado) {
  const { configuracion, orden } = estado;
  const { datos, casilla } = configuracion;
  const [columnas, filas] = cubren(configuracion);
  const medidas: Medidas = {
    '--columnas': columnas,
    '--filas': filas,
    '--de-ancho': datos[0],
    '--de-alto': datos[1],
  };
  const enLista = esLista(configuracion);
  return (
    <div className="indices-tabla" data-lista={enLista ? '' : undefined} style={medidas}>
      <span
        className="indices-hoja"
        data-cuadricula={!enLista && datos[0] <= CON_CUADRICULA ? '' : undefined}
        aria-hidden
      />
      {orden
        .toSorted((uno, otro) => uno - otro)
        .map((numero) => (
          <Bloque key={numero} estado={estado} numero={numero} pieza={pieza} />
        ))}
      {!enLista && datos[0] > CON_CUADRICULA && <Imagen estado={estado} />}
      <span className="indices-filo" aria-hidden />
      {casilla !== null && <Cruz configuracion={configuracion} casilla={casilla} />}
    </div>
  );
}

/** Las tres cuentas: la división dice el bloque, el resto, el hilo, y con la fila y la columna sale el sitio. */
function Cuenta({ estado, casilla, pieza }: DeEstado & { readonly casilla: Par }) {
  const { configuracion } = estado;
  const { datos, bloque: lado } = configuracion;
  const { bloque, hilo, sitio } = quienEscribe(casilla, configuracion);
  const [x, y] = casilla;
  return (
    <div className="indices-cuenta" {...pieza('casilla')}>
      <p>
        <span>columna</span> {x} = <b>{bloque[0]}</b> · {lado[0]} + <u>{hilo[0]}</u>
      </p>
      <p>
        <span>fila</span> {y} = <b>{bloque[1]}</b> · {lado[1]} + <u>{hilo[1]}</u>
      </p>
      <p>
        <span>sitio</span> {sitio} = {y} · {datos[0]} + {x}
      </p>
      <p data-valor>
        hilo <u>{`(${String(hilo[0])}, ${String(hilo[1])})`}</u> del bloque{' '}
        <b>{`(${String(bloque[0])}, ${String(bloque[1])})`}</b>
      </p>
    </div>
  );
}

/** La memoria entera a lo largo, con lo que acaba de escribir el último bloque y el sitio de la casilla que se sigue. */
function Memoria({ estado, pieza, relacion }: DeEstado & Pick<Props, 'relacion'>) {
  const { configuracion, orden, hechos } = estado;
  const [ancho, alto] = configuracion.datos;
  const ultimo = orden[hechos - 1];
  const trozos = ultimo === undefined ? [] : trozosDe(ultimo, configuracion);
  const { casilla } = configuracion;
  const sitio = casilla === null ? null : quienEscribe(casilla, configuracion).sitio;
  const medidas: Medidas = { '--x': sitio === null ? 0 : (sitio + 0.5) / (ancho * alto) };
  return (
    <div className="indices-memoria" {...pieza('memoria')}>
      <p>
        La memoria, <span data-valor>{valorDe(estado, 'memoria')}</span>
      </p>
      <span className="indices-tira" style={medidas}>
        <svg viewBox={`0 0 ${String(ancho * alto)} 1`} preserveAspectRatio="none" aria-hidden>
          <path
            data-escrito
            d={trozos
              .map(([desde, hasta]) => `M${String(desde)} 0h${String(hasta - desde + 1)}v1H${String(desde)}z`)
              .join('')}
          />
          <path
            d={Array.from({ length: alto - 1 }, (_, fila) => `M${String((fila + 1) * ancho)} 0v1`).join('')}
          />
        </svg>
        {sitio !== null && <i {...relacion('casilla', 'memoria')} />}
      </span>
    </div>
  );
}

/** Los bloques que salen de la división, y dónde empieza cada uno. */
function Lista({ estado, pieza }: DeEstado) {
  const { datos, bloque, redondea } = estado.configuracion;
  const [largo] = cubren(estado.configuracion);
  const cortes = Array.from({ length: Math.ceil(datos[0] / bloque[0]) }, (_, i) => i * bloque[0]);
  const entre = `${redondea ? `(${String(datos[0])} + ${String(bloque[0] - 1)})` : String(datos[0])} / ${String(bloque[0])}`;
  return (
    <>
      <p className="indices-formula">
        <span>bloques =</span> {entre} = <b>{estado.orden.length}</b>
      </p>
      <div>
        <Tabla estado={estado} pieza={pieza} />
        <p className="indices-cortes" aria-hidden>
          {[...cortes, datos[0]].map((corte) => {
            const medidas: Medidas = { '--x': corte / largo };
            return (
              <span key={corte} style={medidas}>
                {corte}
              </span>
            );
          })}
        </p>
      </div>
    </>
  );
}

const TOTALES = ['rejilla', 'datos', 'sobran'] as const;

function Vista({ estado, paso, pieza, relacion }: Props) {
  const { configuracion } = estado;
  const totales = TOTALES.flatMap((id) => {
    const suya = mesaDeLosIndices.motor.examinar(estado, id);
    return suya === null ? [] : [{ id, nombre: suya.nombre, valor: suya.valor }];
  });
  return (
    <Dibujo paso={paso}>
      {esLista(configuracion) ? (
        <Lista estado={estado} pieza={pieza} />
      ) : (
        <>
          <Tabla estado={estado} pieza={pieza} />
          {configuracion.casilla !== null && (
            <Cuenta estado={estado} casilla={configuracion.casilla} pieza={pieza} />
          )}
          <Memoria estado={estado} pieza={pieza} relacion={relacion} />
        </>
      )}
      <Valores valores={totales} letras={31} pieza={pieza} />
    </Dibujo>
  );
}

export default registrarVista(mesaDeLosIndices, { Vista, ajustes, ajustables });
