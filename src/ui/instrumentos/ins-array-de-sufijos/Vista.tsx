/**
 * Un diccionario con todos los finales del texto. A la izquierda, lo único que se guarda, que son los números. Las filas se
 * van cerrando por arriba y por abajo hasta que quedan las que empiezan por el patrón. Encima está el texto, y cada fila que
 * se mira es un salto a otro sitio.
 */
import { mesaDeLosFinales } from '#dominio/instrumentos/ins-array-de-sufijos/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-array-de-sufijos/motor.ts';
import { deFinal, loMirado } from '#dominio/instrumentos/ins-array-de-sufijos/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { arco, laUltima, lecturas, queLetra, zonasDe } from './diccionario.ts';
import type { Comparada, Zona } from './diccionario.ts';

type Props = PropsDeVista<typeof mesaDeLosFinales>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

/** Unas letras en fila. Las que se acaban de comparar van marcadas. */
const Letras = ({
  texto,
  comparada,
  desde = 0,
}: {
  readonly texto: string;
  readonly comparada: Comparada | null;
  /** Dónde empieza la comparación, contando desde la primera de estas letras. */
  readonly desde?: number;
}) => (
  <>
    {Array.from(texto).map((letra, lugar) => (
      <b key={lugar} data-letra={comparada === null ? undefined : queLetra(comparada, lugar - desde)}>
        {letra}
      </b>
    ))}
  </>
);

// — El texto ————————————————————————————————————————————————————————————————————————————————————

function Texto({
  estado,
  comparada,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly comparada: Comparada | null }) {
  const { texto } = estado;
  const sitios = lecturas(estado);
  return (
    <div className="finales__texto" {...pieza('texto')}>
      <svg viewBox={`0 0 ${texto.length} 1`} preserveAspectRatio="none" aria-hidden="true">
        {sitios.slice(1).map((sitio, lugar) => (
          <path
            key={sitio}
            d={arco(sitios[lugar] ?? sitio, sitio, texto.length)}
            data-ultimo={si(lugar === sitios.length - 2)}
          />
        ))}
      </svg>
      <div className="finales__pasos" aria-hidden>
        {sitios.map((sitio, lugar) => {
          const suSitio: Medidas = { '--sitio': sitio };
          return (
            <i key={sitio} style={suSitio} data-ultimo={si(lugar === sitios.length - 1)}>
              {lugar + 1}
            </i>
          );
        })}
      </div>
      <p className="finales__cinta">
        <Letras texto={texto} comparada={comparada} desde={comparada?.sitio ?? 0} />
      </p>
      <p className="finales__sitios" aria-hidden>
        {Array.from(texto).map((_, sitio) => (
          <small key={sitio}>{sitio}</small>
        ))}
      </p>
    </div>
  );
}

// — La lista ————————————————————————————————————————————————————————————————————————————————————

const COMO_SE_LLAMA: Readonly<Record<Zona['como'], string>> = {
  antes: 'antes',
  despues: 'después',
  dentro: 'coinciden',
  pendiente: 'por mirar',
};

function Lista({
  estado,
  comparada,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly comparada: Comparada | null }) {
  const { texto, sa, patron } = estado;
  return (
    <div className="finales__lista">
      <p className="finales__patron">
        <small>sitio</small>
        <span {...pieza('patron')}>
          <Letras texto={patron} comparada={comparada} />
        </span>
        <span className="finales__cuentas" {...pieza('mirado')}>
          van&nbsp;<em data-valor>{loMirado(estado)}</em>
        </span>
      </p>
      {zonasDe(estado).map(({ como, desde, hasta }) => {
        const medidas: Medidas = { '--desde': desde, '--cuantas': hasta - desde };
        return (
          <div key={`${como}-${String(desde)}`} className="finales__zona" data-como={como} style={medidas}>
            <small>{como === 'dentro' && hasta - desde === 1 ? 'coincide' : COMO_SE_LLAMA[como]}</small>
            {sa.slice(desde, hasta).map((sitio, lugar) => {
              const mirada = comparada?.fila === desde + lugar;
              return (
                <p key={sitio} data-mirada={si(mirada)}>
                  <span {...pieza(deFinal(sitio))}>
                    <i>{sitio}</i>
                    <Letras texto={texto.slice(sitio)} comparada={mirada ? comparada : null} />
                  </span>
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

function Vista({ estado, paso, pieza }: Props) {
  const comparada = laUltima(estado);
  const medidas: Medidas = { '--letras': estado.texto.length };
  return (
    <Dibujo paso={paso} mira="[data-mirada]">
      <div className="finales" style={medidas}>
        <Texto estado={estado} comparada={comparada} pieza={pieza} />
        <Lista estado={estado} comparada={comparada} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const viajes = ({
  estado,
  sucesos,
}: {
  readonly estado: Props['estado'];
  readonly sucesos: Props['sucesos'];
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] =>
    suceso.tipo === 'mira'
      ? [
          {
            desde: 'texto',
            hacia: deFinal(estado.sa[suceso.fila] ?? 0),
            que: suceso.final.slice(0, suceso.letras),
            tramo: [0, 0.7],
          },
        ]
      : [],
  );

// — Lo que se puede escribir ————————————————————————————————————————————————————————————————————————

const LETRAS_DEL_TEXTO = 11;
const LETRAS_DEL_PATRON = 6;

/** Sin eñes: en el orden de los códigos van detrás de la zeta, y la lista no saldría como en un diccionario. */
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

export default registrarVista(mesaDeLosFinales, {
  Vista,
  viajes,
  ajustables: [LIBRE],
  ajustes: [
    campo('texto', 'El texto', LETRAS_DEL_TEXTO, 'el texto'),
    campo('patron', 'El patrón', LETRAS_DEL_PATRON, 'el patrón'),
  ],
});
