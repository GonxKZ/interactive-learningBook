/**
 * Una tira de papel, que es la lambda, y una caja con un hueco, las dos con la misma regla de bytes. La tira baja al
 * hueco si cabe y se deja; si no, pasa por detrás de la caja y se queda en el montón, y de ella solo entra la dirección.
 */
import type { CSSProperties } from 'react';
import { mesaDeLasCajas } from '#dominio/instrumentos/ins-memoria-que-pide-function/instrumento.ts';
import {
  BYTES_COMO_MUCHO,
  CAJAS,
  CAPTURAS,
  DATOS,
  DE_LA_CAJA,
  disponer,
  escribirSentencia,
  letraDe,
} from '#dominio/instrumentos/ins-memoria-que-pide-function/lambda.ts';
import type { Captura } from '#dominio/instrumentos/ins-memoria-que-pide-function/lambda.ts';
import {
  PREGUNTAS,
  dondeEsta,
  respuestaDe,
  yaSobra,
} from '#dominio/instrumentos/ins-memoria-que-pide-function/piezas.ts';
import type { Estado, Pregunta } from '#dominio/instrumentos/ins-memoria-que-pide-function/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLasCajas>;

type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
/** Medidas del dibujo que usa la hoja de estilos. */
const conMedidas = (medidas: Medidas): Medidas => medidas;
/** De qué byte a qué byte, en la regla que comparten la tira, la caja y el bloque. */
const enBytes = (desde: number, bytes: number): Medidas => conMedidas({ '--desde': desde, '--bytes': bytes });

const PALABRA = 8;
const MARCAS = Array.from({ length: BYTES_COMO_MUCHO / PALABRA + 1 }, (_, lugar) => lugar * PALABRA);

/** El tipo tal como se escribe, sin `std::`. */
const tipoCorto = (captura: Captura): string => DATOS[captura].tipo.replace('std::', '');

/** Con un sitio por donde partirlo, si no entra entero. */
function Tipo({ de }: { readonly de: Captura }) {
  const [antes = '', despues] = tipoCorto(de).split('_');
  return despues === undefined ? (
    antes
  ) : (
    <>
      {antes}_<wbr />
      {despues}
    </>
  );
}

/** Un renglón de código que, si no entra, se parte a los lados de `<void()>`, y nunca entre una letra y lo que vale. */
function Renglon({ codigo }: { readonly codigo: string }) {
  const [caja = '', guardar] = codigo
    .replace('{ … }', '{\u00A0…\u00A0}')
    .replaceAll(/\b([a-f]) = /gu, '$1\u00A0=\u00A0')
    .split('<void()>');
  return (
    <span>
      {caja}
      {guardar !== undefined && (
        <>
          <wbr />
          {`<void()>${guardar}`}
        </>
      )}
    </span>
  );
}

const yaMedida = (estado: Estado): boolean => respuestaDe(estado, 'cabe') !== null;
const yaMirada = (estado: Estado): boolean =>
  estado.fase === 'rechazada' || respuestaDe(estado, 'se-lleva') !== null;

function Tira({ estado, anterior, pieza }: Props) {
  const { capturas } = estado;
  const { sitios, rellenos, bytes } = disponer(capturas);
  return (
    <span
      className="cabe__tira"
      data-mirada={yaMirada(estado) ? '' : undefined}
      style={enBytes(0, bytes)}
      {...pieza('lambda')}
    >
      {capturas.map((captura, lugar) => {
        const sitio = sitios[lugar];
        return (
          sitio !== undefined && (
            <span
              key={`${String(lugar)}-${captura}`}
              className="cabe__dato"
              data-copia={DATOS[captura].copia}
              data-nuevo={anterior !== null && anterior.capturas[lugar] !== captura ? '' : undefined}
              style={enBytes(sitio.desde, sitio.bytes)}
              {...pieza(`lambda/${String(lugar)}`)}
            >
              <b>{letraDe(lugar)}</b>
              <i>
                <Tipo de={captura} />
              </i>
            </span>
          )
        );
      })}
      {rellenos.map(({ desde, bytes: vacios }) => (
        <span
          key={`relleno-${String(desde)}`}
          className="cabe__relleno"
          style={enBytes(desde, vacios)}
          {...pieza(`lambda/relleno-${String(desde)}`)}
        />
      ))}
    </span>
  );
}

function Caja(props: Props) {
  const { estado, pieza } = props;
  const { nombre, hueco, mide } = DE_LA_CAJA[estado.caja];
  const prestada = estado.caja === 'prestada';
  const llena = estado.fase === 'guardada';
  const dentro = dondeEsta(estado) === 'hueco';
  const direccion = llena && <span className="cabe__direccion" aria-hidden="true" />;
  const funciones = prestada
    ? ([['llamar', 'llama']] as const)
    : ([
        ['gestor', 'cuida'],
        ['llamar', 'llama'],
      ] as const);
  return (
    <>
      <div className="cabe__caja" style={enBytes(0, mide)} {...pieza('caja')}>
        <span className="cabe__hueco" style={enBytes(0, hueco)} {...pieza('caja/hueco')}>
          {dentro ? <Tira {...props} /> : direccion}
          {estado.fase === 'rechazada' && <em className="cabe__sello">no compila</em>}
          <small>{prestada ? 'dónde' : 'hueco'}</small>
        </span>
        {funciones.map(([cual, rotulo], lugar) => (
          <span
            key={cual}
            className="cabe__funcion"
            style={enBytes(hueco + lugar * PALABRA, PALABRA)}
            {...pieza(`caja/${cual}`)}
          >
            {direccion}
            <small>{rotulo}</small>
          </span>
        ))}
      </div>
      <span className="cabe__titulo">
        <code>
          <span>std::</span>
          {nombre.replace('std::', '')}
        </code>
        <span>, {mide} bytes</span>
      </span>
    </>
  );
}

/** Los dos filos del hueco, subidos hasta la tira: lo que quede fuera de ellos no cabe. */
function Plomadas({ estado }: Pick<Props, 'estado'>) {
  const { hueco } = DE_LA_CAJA[estado.caja];
  const { bytes } = disponer(estado.capturas);
  return (
    <>
      <span className="cabe__plomadas" style={enBytes(0, hueco)} aria-hidden="true" />
      {bytes > hueco && (
        <span className="cabe__sobra" style={enBytes(hueco, bytes - hueco)} aria-hidden="true" />
      )}
    </>
  );
}

function Lienzo(props: Props) {
  const { estado, anterior, pieza, relacion } = props;
  const { bytes } = disponer(estado.capturas);
  const donde = dondeEsta(estado);
  const apunta = estado.fase === 'guardada' && donde !== 'hueco';
  return (
    <div
      className="cabe__lienzo"
      data-de={dondeEsta(anterior ?? estado)}
      data-a={donde}
      style={conMedidas({ '--mide': bytes })}
    >
      <span className="cabe__regla" aria-hidden="true">
        {MARCAS.map((marca) => (
          <i key={marca} style={enBytes(marca, 0)}>
            {marca}
          </i>
        ))}
      </span>
      {donde !== 'suelta' && <span className="cabe__molde" style={enBytes(0, bytes)} aria-hidden="true" />}
      <span className="cabe__monton" aria-hidden="true">
        montón
      </span>
      {donde === 'bloque' && (
        <span className="cabe__bloque" style={enBytes(0, bytes)} {...pieza('bloque')}>
          <Tira {...props} />
          <small>{bytes} bytes</small>
        </span>
      )}
      <Caja {...props} />
      {apunta && (
        <span
          className="cabe__hilo"
          data-sube={donde === 'suelta' ? '' : undefined}
          {...relacion('caja/hueco', donde === 'bloque' ? 'bloque' : 'lambda')}
        />
      )}
      {donde === 'suelta' && <Tira {...props} />}
      {yaMedida(estado) && donde === 'suelta' && <Plomadas estado={estado} />}
    </div>
  );
}

const PREGUNTA_CORTA: Readonly<Record<Pregunta, string>> = {
  'se-acepta': '¿La acepta?',
  cabe: '¿Cabe?',
  'se-lleva': '¿Se muda?',
};

/** Con qué se ha contestado, en dos o tres palabras. */
function porQue({ capturas, caja }: Estado, pregunta: Pregunta, respuesta: boolean): string {
  const { hueco, pideCopia, pideBytes } = DE_LA_CAJA[caja];
  if (pregunta === 'se-acepta') return respuesta ? (pideCopia ? 'se copia' : 'le da igual') : 'no compila';
  if (pregunta === 'cabe')
    return `${String(disponer(capturas).bytes)} ${respuesta ? '≤' : '>'} ${String(hueco)}`;
  if (respuesta) return pideBytes ? 'por bytes' : 'se mueve';
  const culpables = capturas.flatMap((captura, lugar) =>
    DATOS[captura].copia === 'los-bytes' ? [] : [letraDe(lugar)],
  );
  return `por ${culpables.join(', ')}`;
}

function Preguntas({ estado, pieza }: Props) {
  const { bytes } = disponer(estado.capturas);
  const pedido = dondeEsta(estado) === 'bloque' ? `${String(bytes)} bytes` : 'ninguna';
  return (
    <div className="cabe__cuentas">
      <div className="cabe__preguntas" {...pieza('preguntas')}>
        {PREGUNTAS.map((pregunta) => {
          const respuesta = respuestaDe(estado, pregunta);
          const sobra = yaSobra(estado, pregunta);
          return (
            <span key={pregunta} className="cabe__cuenta" {...pieza(`preguntas/${pregunta}`)}>
              <span>{PREGUNTA_CORTA[pregunta]}</span>
              <b data-valor data-no={respuesta === false ? '' : undefined}>
                {respuesta === null ? (sobra ? '–' : '\u00A0') : respuesta ? 'sí' : 'no'}
              </b>
              <span>
                {respuesta === null ? (sobra ? 'da igual' : '\u00A0') : porQue(estado, pregunta, respuesta)}
              </span>
            </span>
          );
        })}
      </div>
      <span className="cabe__cuenta" {...pieza('cuenta')}>
        <span>Peticiones</span>
        <b>{estado.fase === 'rechazada' ? '–' : estado.peticiones}</b>
        <span>{estado.fase === 'guardada' ? pedido : '\u00A0'}</span>
      </span>
    </div>
  );
}

/** Lo que se puede meter entre los corchetes. Se toca y aparece al final de la tira. */
function Cajon({ actuar }: Pick<Props, 'actuar'>) {
  return (
    <div className="cabe__cajon">
      {CAPTURAS.map((captura) => (
        <button
          key={captura}
          type="button"
          aria-label={`Capturar otro ${DATOS[captura].tipo}`}
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'poner', captura })}
        >
          <Tipo de={captura} />
        </button>
      ))}
    </div>
  );
}

function Vista(props: Props) {
  const { estado, sucesos, paso, medio, escena, actuar } = props;
  const { bytes } = disponer(estado.capturas);
  return (
    <div
      className="cabe banco__desliza"
      data-llega={sucesos[0]?.tipo}
      data-fase={estado.fase}
      data-caja={estado.caja}
      data-corta={bytes <= DE_LA_CAJA.function.mide ? '' : undefined}
      data-enteros={estado.capturas.includes('entero') ? '' : undefined}
      style={conMedidas({ '--llega-en': paso })}
    >
      <code className="cabe__codigo">
        {escribirSentencia(estado.capturas, estado.caja).map((codigo) => (
          <Renglon key={codigo} codigo={codigo} />
        ))}
      </code>
      <Lienzo {...props} />
      <Preguntas {...props} />
      {escena === 'libre' && medio === 'pantalla' && <Cajon actuar={actuar} />}
    </div>
  );
}

/** Lo que mide la tira va a la pregunta de si cabe. Cuando se guarda fuera, su dirección va a la caja. */
export function viajes({ sucesos, estado }: Pick<Props, 'sucesos' | 'estado'>): readonly Viaje[] {
  const { bytes } = disponer(estado.capturas);
  return sucesos.some(({ tipo }) => tipo === 'medida')
    ? [{ desde: 'lambda', hacia: 'preguntas/cabe', que: `${String(bytes)} bytes` }]
    : [];
}

export default registrarVista(mesaDeLasCajas, {
  Vista,
  viajes,
  // La última captura se quita desde fuera, y las cajas en las que no está se ofrecen siempre.
  acciones: ({ capturas, caja }) => [
    ...(capturas.length === 0 ? [] : [{ tipo: 'quitar', lugar: capturas.length - 1 } as const]),
    ...CAJAS.filter((otra) => otra !== caja).map((otra) => ({ tipo: 'caja', caja: otra }) as const),
  ],
});
