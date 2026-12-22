/** Lo que ha dado el trozo elegido en cada etapa, una tira de papel debajo de otra. */
import { useId, useMemo, type CSSProperties, type Dispatch, type ReactElement } from 'react';
import { escribirCorto } from '#dominio/lenguaje-l/taller/al-margen.ts';
import { recortarArbol, type Pieza } from '#dominio/lenguaje-l/taller/arbol-recortado.ts';
import type { NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { extraer, haciaFuera, type ProgramaEnHojas, type Renglon } from '#dominio/lenguaje-l/taller/hojas.ts';
import { trozoDe } from '#dominio/lenguaje-l/posicion.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import type { AccionDeTaller, EstadoDeTaller } from './estado.ts';
import type { Observacion } from './simulacion.ts';

export const TITULOS: Readonly<Record<NombreDeHoja, string>> = {
  fichas: 'Fichas',
  arbol: 'Árbol',
  pila: 'Máquina de pila',
  intermedio: 'Tres direcciones',
  procesador: 'x86-64',
  navegador: 'WebAssembly',
};
/** Cuántas líneas se ven de cada etapa con todas a la vista, y cuántas en una abierta. */
const EN_TIRA = { ancho: 5, estrecho: 2 } as const;
const EN_FICHAS = { ancho: 24, estrecho: 12 } as const;
const ABIERTA = 26;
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
      <p className="tl-nota" aria-live="polite">
        {senalado === null ? null : (
          <>
            <code>{senalado.texto.trim()}</code> <Marcado texto={senalado.glosa} />
          </>
        )}
      </p>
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
    <section className="tl-tira" data-hoja={cual} data-ajena={dentroDe !== null} aria-labelledby={titulo}>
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
        {cual === 'arbol' ? <Arbol {...props} /> : <Lineas {...props} renglones={renglones} />}
      </div>
    </section>
  );
}

function Lineas({
  cual,
  renglones,
  senalado,
  abierta,
  hacer,
}: PropsDeTira & { readonly renglones: readonly Renglon[] }): ReactElement {
  const { ancho, estrecho } = cual === 'fichas' ? EN_FICHAS : EN_TIRA;
  const maximo = abierta ? ABIERTA * (cual === 'fichas' ? 6 : 1) : ancho;
  const senalar = (renglon: Renglon | null) => (): void => {
    hacer({ tipo: 'senalar', renglon });
  };
  return (
    <ol className={cual === 'fichas' ? 'tl-fichas' : 'tl-lineas'}>
      {renglones.slice(0, maximo).map((renglon) => (
        <li key={renglon.id}>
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
            {cual !== 'fichas' && <span className="tl-margen">{renglon.margen}</span>}
            <code>{renglon.texto.trimEnd()}</code>
          </button>
        </li>
      ))}
      <Faltan clase="ancho" cuantas={renglones.length - maximo} cual={cual} abierta={abierta} hacer={hacer} />
      {!abierta && (
        <Faltan
          clase="estrecho"
          cuantas={renglones.length - estrecho}
          cual={cual}
          abierta={abierta}
          hacer={hacer}
        />
      )}
    </ol>
  );
}

/** Cuántas líneas no caben. En un teléfono caben menos, y la hoja de estilos elige cuál de las dos se lee. */
function Faltan({
  clase,
  cuantas,
  cual,
  abierta,
  hacer,
}: Pick<PropsDeTira, 'cual' | 'abierta' | 'hacer'> & {
  readonly clase: 'ancho' | 'estrecho';
  readonly cuantas: number;
}): ReactElement | null {
  if (cuantas <= 0) return null;
  const texto = `y ${cuantas} más`;
  return (
    <li className={`tl-faltan tl-faltan--${clase}`}>
      {abierta ? (
        <span>{texto}</span>
      ) : (
        <button
          type="button"
          onClick={() => {
            hacer({ tipo: 'abrir', hoja: cual });
          }}
        >
          {texto}
        </button>
      )}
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
    const [arriba, abajo] = [suyo.piso + 0.62, piso + 0.12];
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
