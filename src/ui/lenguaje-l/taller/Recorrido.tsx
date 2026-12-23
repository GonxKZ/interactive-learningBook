/** Lo que ha dado el trozo elegido en cada etapa, una tira de papel debajo de otra. */
import { useId, useMemo, useState, type CSSProperties, type Dispatch, type ReactElement } from 'react';
import { escribirCorto } from '#dominio/lenguaje-l/taller/al-margen.ts';
import { recortarArbol, type Pieza } from '#dominio/lenguaje-l/taller/arbol-recortado.ts';
import type { NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { extraer, haciaFuera, type ProgramaEnHojas, type Renglon } from '#dominio/lenguaje-l/taller/hojas.ts';
import { trozoDe } from '#dominio/lenguaje-l/posicion.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import type { AccionDeTaller, EstadoDeTaller } from './estado.ts';
import { Folio } from './Folio.tsx';
import type { Observacion } from './simulacion.ts';

export const TITULOS: Readonly<Record<NombreDeHoja, string>> = {
  fichas: 'Fichas',
  arbol: 'Árbol',
  pila: 'Máquina de pila',
  intermedio: 'Tres direcciones',
  procesador: 'x86-64',
  navegador: 'WebAssembly',
};
/** Cuántos renglones ocupa como mucho cada etapa con todas a la vista. El último puede ser «y 3 más». */
const EN_TIRA = { ancho: 4, estrecho: 3 } as const;
const EN_FICHAS = { ancho: 24, estrecho: 12 } as const;
/** Cuántas caben en una página cuando la etapa está abierta. Las líneas llevan al lado lo que hacen. */
/** Las que se imprimen en papel, y las que se leen sin JavaScript, donde no se puede abrir la etapa. */
const EN_PAPEL = 24;
const POR_PAGINA = { fichas: 100, lineas: 12 } as const;
/** Cuántas líneas se ven en esos renglones. Si solo sobra una, es ella la que ocupa el último. */
const seVen = (cuantas: number, renglones: number): number =>
  cuantas <= renglones ? cuantas : renglones - 1;
const MEDIDAS = { cerrada: { hojas: 7, pisos: 3 }, abierta: { hojas: 9, pisos: 7 } } as const;

interface PropsDeRecorrido {
  readonly estado: EstadoDeTaller;
  readonly observacion: Observacion;
  readonly hojas: readonly NombreDeHoja[];
  readonly hacer: Dispatch<AccionDeTaller>;
}

const enUnaLinea = (texto: string): string => {
  const seguido = texto.replaceAll(/\s+/gu, ' ');
  return seguido.length <= 44 ? seguido : `${seguido.slice(0, 43)}…`;
};

const DE_QUE_SON = {
  pila: 'de la máquina de pila',
  intermedio: 'de tres direcciones',
  procesador: 'de x86-64',
  navegador: 'de WebAssembly',
} as const;

/** Cuánto ocupa el trozo elegido en cada etapa. Si en alguna no da nada por separado no hay qué comparar. */
function contarLineas(
  programa: ProgramaEnHojas,
  elegido: number,
  hojas: readonly NombreDeHoja[],
): string | null {
  const cuentas = hojas.flatMap((cual) => {
    if (cual === 'fichas' || cual === 'arbol') return [];
    const { renglones, dentroDe } = extraer(programa, cual, elegido);
    return [{ cual, cuantas: dentroDe === null ? renglones.length : 0 }];
  });
  const [primera, ...otras] = cuentas;
  if (primera === undefined || cuentas.some(({ cuantas }) => cuantas === 0)) return null;
  const fichas = extraer(programa, 'fichas', elegido).renglones.length;
  const instrucciones = [
    `${primera.cuantas} ${primera.cuantas === 1 ? 'instrucción' : 'instrucciones'} ${DE_QUE_SON[primera.cual]}`,
    ...otras.map(({ cual, cuantas }) => `${cuantas} ${DE_QUE_SON[cual]}`),
  ];
  const salen = primera.cuantas === 1 ? 'sale' : 'salen';
  const lista = new Intl.ListFormat('es').format(instrucciones);
  return `De ${fichas === 1 ? '1 ficha' : `${fichas} fichas`} ${salen} ${lista}.`;
}

export function Recorrido({ estado, observacion, hojas, hacer }: PropsDeRecorrido): ReactElement {
  const { programa, elegido, senalado, abierta } = estado;
  const { arbol, texto, comprobado } = programa;
  const lugar = arbol.get(elegido);
  const trozo = lugar === undefined ? '' : enUnaLinea(trozoDe(texto, lugar.nodo.tramo));
  const visto = observacion.seguimiento.valores.get(elegido);
  const tipo = comprobado.tipos.tipos.get(elegido);
  // El primero de los que lo contienen que ocupa más sitio que él: es lo que se elige al ir hacia fuera.
  const fuera = Array.from(haciaFuera(arbol, elegido)).find(
    ({ nodo }) =>
      lugar !== undefined &&
      (nodo.tramo.inicio.indice < lugar.nodo.tramo.inicio.indice ||
        nodo.tramo.fin.indice > lugar.nodo.tramo.fin.indice),
  );
  const visibles = abierta === null ? hojas : [abierta];
  return (
    <div className="tl-recorrido" data-abierta={abierta ?? undefined}>
      <p className="tl-elegido">
        <button
          type="button"
          className="tl-trozo"
          disabled={fuera === undefined}
          onClick={() => {
            if (fuera !== undefined) hacer({ tipo: 'elegir', nodo: fuera.nodo.id });
          }}
        >
          <code>{trozo}</code>
          <span className="tl-oculto">. Elegir lo que lo contiene</span>
        </button>
        <Valor visto={visto} tipo={tipo === undefined} siguiendo={estado.siguiendo} />
      </p>
      {visibles.map((cual) => (
        <Tira
          key={cual}
          cual={cual}
          programa={programa}
          elegido={elegido}
          senalado={senalado}
          abierta={abierta === cual}
          observacion={observacion}
          hacer={hacer}
        />
      ))}
      <div className="tl-nota" data-sobra={abierta !== null && abierta !== 'fichas' && abierta !== 'arbol'}>
        {senalado === null && abierta === null && <p>{contarLineas(programa, elegido, hojas)}</p>}
        <p aria-live="polite">
          {senalado !== null && (
            <>
              <code>{senalado.texto.trim()}</code> <Marcado texto={senalado.glosa} />
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Valor({
  visto,
  tipo,
  siguiendo,
}: {
  readonly visto: { readonly valor: Parameters<typeof escribirCorto>[0]; readonly veces: number } | undefined;
  /** Si el trozo no es una expresión: entonces no vale nada, y no hay nada que decir. */
  readonly tipo: boolean;
  readonly siguiendo: number;
}): ReactElement | null {
  if (visto === undefined) {
    return tipo ? null : (
      <span className="tl-vale">la partícula {siguiendo} no ha pasado por aquí en este paso</span>
    );
  }
  return (
    <span className="tl-vale">
      <b>{escribirCorto(visto.valor)}</b>
      {visto.veces > 1 && ` la última de ${visto.veces} veces`}
    </span>
  );
}

interface PropsDeTira {
  readonly cual: NombreDeHoja;
  readonly programa: ProgramaEnHojas;
  readonly elegido: number;
  readonly senalado: Renglon | null;
  readonly abierta: boolean;
  readonly observacion: Observacion;
  readonly hacer: Dispatch<AccionDeTaller>;
}

function Tira(props: PropsDeTira): ReactElement {
  const { cual, programa, elegido, abierta, hacer } = props;
  const titulo = useId();
  const { renglones, dentroDe } = useMemo(() => extraer(programa, cual, elegido), [programa, cual, elegido]);
  const contenedor = dentroDe === null ? undefined : programa.arbol.get(dentroDe);
  return (
    <div
      className="tl-tira"
      role="group"
      data-hoja={cual}
      data-ajena={dentroDe !== null}
      aria-labelledby={titulo}
    >
      <h3 className="tl-titulo" id={titulo}>
        <button
          type="button"
          aria-expanded={abierta}
          onClick={() => {
            hacer({ tipo: 'abrir', hoja: abierta ? null : cual });
          }}
        >
          {TITULOS[cual]}
        </button>
      </h3>
      <div className="tl-hoja">
        {contenedor !== undefined && (
          <p className="tl-ajena">
            Aquí no da nada por separado. Va dentro de{' '}
            <code>{enUnaLinea(trozoDe(programa.texto, contenedor.nodo.tramo))}</code>:
          </p>
        )}
        {cual === 'arbol' ? (
          <Arbol {...props} />
        ) : (
          // Con otro trozo se empieza otra vez por la primera página.
          <Lineas key={`${elegido}-${abierta}`} {...props} renglones={renglones} />
        )}
      </div>
    </div>
  );
}

function Lineas({
  cual,
  renglones,
  senalado,
  abierta,
  hacer,
}: PropsDeTira & { readonly renglones: readonly Renglon[] }): ReactElement {
  const [pagina, setPagina] = useState(0);
  const sonFichas = cual === 'fichas';
  const { length: total } = renglones;
  const caja = sonFichas ? EN_FICHAS : EN_TIRA;
  const [ancho, estrecho] = [seVen(total, caja.ancho), seVen(total, caja.estrecho)];
  const caben = !abierta ? EN_PAPEL : sonFichas ? POR_PAGINA.fichas : POR_PAGINA.lineas;
  const dondeCabe = (lugar: number): 'siempre' | 'ancho' | 'papel' =>
    abierta || lugar < estrecho ? 'siempre' : lugar < ancho ? 'ancho' : 'papel';
  const primera = pagina * caben;
  const senalar = (renglon: Renglon | null) => (): void => {
    hacer({ tipo: 'senalar', renglon });
  };
  return (
    <>
      <ol className={sonFichas ? 'tl-fichas' : 'tl-lineas'} start={primera + 1}>
        {renglones.slice(primera, primera + caben).map((renglon, lugar) => (
          <li key={renglon.id} data-cabe={dondeCabe(lugar)}>
            <button
              type="button"
              className="tl-linea"
              data-encendida={senalado?.id === renglon.id || senalado?.nodo === renglon.nodo}
              onPointerEnter={senalar(renglon)}
              onPointerLeave={senalar(null)}
              onFocus={senalar(renglon)}
              onBlur={senalar(null)}
              onClick={senalar(renglon)}
            >
              {!sonFichas && <span className="tl-margen">{renglon.margen}</span>}
              <code>{renglon.texto.trimEnd()}</code>
              {abierta && !sonFichas && (
                <span className="tl-glosa">
                  <Marcado texto={renglon.glosa} />
                </span>
              )}
            </button>
          </li>
        ))}
        {!abierta && (
          <>
            <Faltan clase="ancho" cuantas={total - ancho} cual={cual} hacer={hacer} />
            <Faltan clase="estrecho" cuantas={total - estrecho} cual={cual} hacer={hacer} />
            <Faltan clase="papel" cuantas={total - EN_PAPEL} cual={cual} hacer={hacer} />
          </>
        )}
      </ol>
      {abierta && (
        <Folio
          que={sonFichas ? 'Fichas' : 'Líneas'}
          primero={primera + 1}
          ultimo={Math.min(primera + caben, total)}
          total={total}
          pasar={(hacia) => {
            setPagina(pagina + hacia);
          }}
        />
      )}
    </>
  );
}

/** Cuántas líneas no caben. Depende de dónde se lea, y la hoja de estilos elige cuál de las tres se ve. */
function Faltan({
  clase,
  cuantas,
  cual,
  hacer,
}: Pick<PropsDeTira, 'cual' | 'hacer'> & {
  readonly clase: 'ancho' | 'estrecho' | 'papel';
  readonly cuantas: number;
}): ReactElement | null {
  if (cuantas <= 0) return null;
  return (
    <li className={`tl-faltan tl-faltan--${clase}`}>
      <button
        type="button"
        onClick={() => {
          hacer({ tipo: 'abrir', hoja: cual });
        }}
      >
        y {cuantas} más
      </button>
    </li>
  );
}

const ALTO_DE_PISO = 2.6;

function Arbol({ programa, elegido, senalado, abierta, observacion, hacer }: PropsDeTira): ReactElement {
  const piezas = useMemo(
    () => recortarArbol(programa.texto, programa.arbol, elegido, abierta ? MEDIDAS.abierta : MEDIDAS.cerrada),
    [programa, elegido, abierta],
  );
  const pisos = 1 + Math.max(...piezas.map(({ piso }) => piso));
  const porNodo = new Map(piezas.map((pieza) => [pieza.nodo, pieza]));
  const hilo = ({ x, piso, padre }: Pieza): string | null => {
    const suyo = padre === null ? undefined : porNodo.get(padre);
    if (suyo === undefined) return null;
    // Una pieza sin valor es la mitad de alta.
    const borde = observacion.seguimiento.valores.has(suyo.nodo) ? 0.62 : 0.36;
    const [arriba, abajo] = [suyo.piso + borde, piso + 0.12];
    const medio = (arriba + abajo) / 2;
    return `M${100 * suyo.x} ${arriba}C${100 * suyo.x} ${medio} ${100 * x} ${medio} ${100 * x} ${abajo}`;
  };
  const medidas: CSSProperties = { blockSize: `${pisos * ALTO_DE_PISO}rem` };
  return (
    <div className="tl-arbol" style={medidas}>
      <svg viewBox={`0 0 100 ${pisos}`} preserveAspectRatio="none" aria-hidden="true">
        {piezas.map((pieza) => {
          const trazo = hilo(pieza);
          return trazo === null ? null : <path key={pieza.nodo} d={trazo} />;
        })}
      </svg>
      {piezas.map(({ nodo, texto, plegada, x, piso, papel }) => {
        const visto = observacion.seguimiento.valores.get(nodo);
        return (
          <button
            key={nodo}
            type="button"
            className="tl-pieza"
            data-plegada={plegada}
            data-encendida={senalado?.nodo === nodo}
            title={papel}
            style={{ insetInlineStart: `${100 * x}%`, insetBlockStart: `${piso * ALTO_DE_PISO}rem` }}
            onClick={() => {
              hacer({ tipo: 'elegir', nodo });
            }}
          >
            <code>{texto}</code>
            {visto !== undefined && <span className="tl-dato">{escribirCorto(visto.valor)}</span>}
          </button>
        );
      })}
    </div>
  );
}
