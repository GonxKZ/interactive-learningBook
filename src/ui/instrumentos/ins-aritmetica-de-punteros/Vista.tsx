import type { CSSProperties } from 'react';
import { insAritmeticaDePunteros } from '#dominio/instrumentos/ins-aritmetica-de-punteros/instrumento.ts';
import type { Accion, Suceso } from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import { describir, PROGRAMA } from '#dominio/instrumentos/ins-aritmetica-de-punteros/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useALaVista } from '../comun/a-la-vista.ts';
import { memoriaDe } from './geometria.ts';
import type { ArrayDibujado, Bandera, Memoria, Salto, Tropiezo } from './geometria.ts';
import { cuentasPosibles, losQueSeMueven, viajesDe } from './gestos.ts';

type Props = PropsDeVista<typeof insAritmeticaDePunteros>;
type ConPieza = Pick<Props, 'pieza'>;

const conNumeros = (
  numeros: Readonly<Record<`--${string}`, number>>,
): CSSProperties & Readonly<Record<`--${string}`, number>> => numeros;

/** Un aspa a lápiz. */
const Aspa = () => (
  <svg className="aritmetica-aspa" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 2.4L10 9.8M9.7 2L2.3 10" />
  </svg>
);

/* — Lo que se calcula ————————————————————————————————————————————————————— */

/** Si todos han dado el mismo paso, cuántos elementos. */
function pasoDeTodos(sucesos: readonly Suceso[]): number | null {
  const pasos = new Set(sucesos.map((uno) => (uno.tipo === 'mueve' ? uno.elementos : null)));
  const [paso] = pasos;
  return sucesos.length > 1 && pasos.size === 1 && paso !== undefined ? paso : null;
}

function Cuenta({ estado: { cuenta, parada }, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const deTodos = pasoDeTodos(sucesos);
  return (
    <p className="aritmetica-cuenta" data-parada={parada === null ? undefined : ''} {...pieza(PROGRAMA)}>
      {parada !== null ? (
        <>
          <Aspa />
          <code data-valor>{parada.expresion}</code>
          <span>no está definido</span>
        </>
      ) : cuenta !== null ? (
        <>
          <code>{cuenta.expresion}</code>
          <span aria-hidden="true">→</span>
          <b data-valor>{cuenta.valor}</b>
        </>
      ) : deTodos !== null ? (
        <>
          <span>A cada puntero,</span>
          <code>{`${deTodos < 0 ? '-=' : '+='} ${String(Math.abs(deTodos))}`}</code>
        </>
      ) : (
        <span>Aún no hay ninguna cuenta</span>
      )}
    </p>
  );
}

function Mandos({ punteros, actuar }: { readonly punteros: readonly string[] } & Pick<Props, 'actuar'>) {
  const deUno = (puntero: string): readonly (readonly [string, Accion])[] => [
    [`${puntero}--`, { tipo: 'mover', puntero, cuanto: -1 }],
    [`${puntero}++`, { tipo: 'mover', puntero, cuanto: 1 }],
    [`*${puntero}`, { tipo: 'leer', puntero }],
  ];
  return (
    <div className="aritmetica-mandos">
      {punteros.map((puntero) => (
        <span key={puntero} role="group" aria-label={`Mover y leer ${puntero}`}>
          {deUno(puntero).map(([escrito, accion]) => (
            <button
              key={escrito}
              type="button"
              disabled={actuar === null}
              aria-label={describir(accion).replaceAll('`', '')}
              onClick={(evento) => {
                evento.preventDefault();
                actuar?.(accion);
              }}
            >
              {escrito}
            </button>
          ))}
        </span>
      ))}
    </div>
  );
}

/* — La memoria ———————————————————————————————————————————————————————————— */

const finalDe = ({ nombre, cuantos }: ArrayDibujado): string => `${nombre} + ${String(cuantos)}`;

function ArrayEnSuSitio({
  array,
  otro,
  pieza,
}: { readonly array: ArrayDibujado; readonly otro: ArrayDibujado | undefined } & ConPieza) {
  const { id, nombre, cuantos, byte, elementos, final } = array;
  return (
    <>
      {elementos.map((elemento) => (
        <span
          key={elemento.id}
          className="aritmetica-en aritmetica-elemento"
          data-leido={elemento.leido ? '' : undefined}
          style={conNumeros({ '--byte': elemento.byte, '--bytes': elemento.bytes })}
          {...pieza(elemento.id)}
        >
          <Valor escrito={elemento.valor} />
        </span>
      ))}
      <span
        className="aritmetica-en aritmetica-nombre"
        style={conNumeros({ '--byte': byte, '--escrito': otro === undefined ? 0 : finalDe(otro).length })}
        {...pieza(id)}
      >
        {`${nombre}[${String(cuantos)}]`}
      </span>
      <span
        className="aritmetica-en aritmetica-final"
        data-pasada-la-mitad={final.byte % 8 >= 4 ? '' : undefined}
        style={conNumeros({ '--byte': final.byte })}
        {...pieza(final.id)}
      >
        {finalDe(array)}
      </span>
    </>
  );
}

/** En una casilla de un byte, las comillas de `'h'` no siempre caben. */
function Valor({ escrito }: { readonly escrito: string }) {
  const letra = /^'(.+)'$/u.exec(escrito)?.[1];
  return letra === undefined ? (
    <span>{escrito}</span>
  ) : (
    <span>
      <i>&apos;</i>
      {letra}
      <i>&apos;</i>
    </span>
  );
}

function BanderaDibujada({
  bandera: { id, nombre, tipo, byte, alFinal, lado },
  salta,
  pieza,
}: { readonly bandera: Bandera; readonly salta: boolean } & ConPieza) {
  return (
    <span
      className="aritmetica-en aritmetica-bandera"
      data-lado={lado}
      data-al-final={alFinal ? '' : undefined}
      data-salta={salta ? '' : undefined}
      style={conNumeros({ '--byte': byte })}
      {...pieza(id)}
    >
      <code>
        <span className="aritmetica-tipo" data-largo={tipo.length > 8 ? '' : undefined}>
          {`${tipo} `}
        </span>
        {`*${nombre}`}
      </code>
    </span>
  );
}

function SaltoDibujado({ salto: { byte, bytes, total } }: { readonly salto: Salto }) {
  return (
    <span
      className="aritmetica-en aritmetica-salto"
      style={conNumeros({ '--byte': byte, '--bytes': bytes })}
      aria-hidden="true"
    >
      {total !== null && <span>{bytes < 4 ? String(total) : `${String(total)} bytes`}</span>}
    </span>
  );
}

/** El primer byte de una fila y el último de la anterior se tocan: el tropiezo se dibuja pegado al último. */
const TropiezoDibujado = ({ tropiezo: { byte, calculando } }: { readonly tropiezo: Tropiezo }) => (
  <span
    className="aritmetica-en aritmetica-tropiezo"
    data-calculando={calculando ? '' : undefined}
    style={conNumeros(
      calculando && byte > 0 ? { '--byte': byte - 1, '--tras': 1 } : { '--byte': byte, '--tras': 0 },
    )}
    aria-hidden="true"
  >
    <Aspa />
  </span>
);

function MemoriaDibujada({
  memoria,
  paso,
  pieza,
}: { readonly memoria: Memoria } & Pick<Props, 'paso' | 'pieza'>) {
  const trozo = useALaVista<HTMLDivElement>('[data-salta], [data-leido], .aritmetica-tropiezo', paso);
  const { porFila, filas, filasDeOcho, arrays, ajenos, banderas, saltos, tropiezo } = memoria;
  return (
    <div ref={trozo} className="aritmetica-desliza banco__desliza">
      <div
        className="aritmetica-memoria"
        data-por-fila={porFila}
        style={conNumeros({ '--filas-anchas': filas, '--filas-de-ocho': filasDeOcho })}
      >
        {Array.from({ length: filasDeOcho }, (_, i) => (
          <span
            key={i}
            className="aritmetica-en aritmetica-lugar"
            data-impar={i % 2 === 1 ? '' : undefined}
            style={conNumeros({ '--byte': i * 8 })}
          >
            {i * 8}
          </span>
        ))}
        {ajenos.map(({ byte, bytes }) => (
          <span
            key={byte}
            className="aritmetica-en aritmetica-ajeno"
            style={conNumeros({ '--byte': byte, '--bytes': bytes })}
            aria-hidden="true"
          />
        ))}
        {arrays.map((array) => (
          <ArrayEnSuSitio
            key={array.id}
            array={array}
            otro={arrays.find(({ final }) => final.byte === array.byte)}
            pieza={pieza}
          />
        ))}
        {saltos.map((salto) => (
          <SaltoDibujado key={`${salto.puntero}-${String(salto.byte)}`} salto={salto} />
        ))}
        {banderas.map((bandera) => (
          <BanderaDibujada
            key={bandera.id}
            bandera={bandera}
            salta={saltos.some(({ puntero }) => puntero === bandera.nombre)}
            pieza={pieza}
          />
        ))}
        {tropiezo !== null && <TropiezoDibujado tropiezo={tropiezo} />}
      </div>
    </div>
  );
}

function Vista({ estado, anterior, sucesos, configuracion, paso, pieza, actuar, medio }: Props) {
  const movibles = losQueSeMueven(configuracion);
  return (
    <div className="aritmetica">
      <Cuenta estado={estado} sucesos={sucesos} pieza={pieza} />
      {medio === 'pantalla' && movibles.length < 3 && (
        <Mandos punteros={movibles} actuar={estado.parada === null ? actuar : null} />
      )}
      <MemoriaDibujada memoria={memoriaDe(estado, anterior)} paso={paso} pieza={pieza} />
    </div>
  );
}

export default registrarVista(insAritmeticaDePunteros, {
  Vista,
  altoFijo: true,
  viajes: viajesDe,
  acciones: cuentasPosibles,
});
