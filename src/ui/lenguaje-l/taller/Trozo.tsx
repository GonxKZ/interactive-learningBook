/** El trozo elegido: lo que vale, las fichas de las que está hecho y su sitio en el árbol. */
import { useMemo, type CSSProperties, type Dispatch, type ReactElement, type ReactNode } from 'react';
import { rotuloDe } from '#dominio/lenguaje-l/arbol.ts';
import { trozoDe } from '#dominio/lenguaje-l/posicion.ts';
import { escribirCorto } from '#dominio/lenguaje-l/taller/al-margen.ts';
import { recortarArbol, type Medidas, type Pieza } from '#dominio/lenguaje-l/taller/arbol-recortado.ts';
import { SIN_CAMBIOS, type Cambio } from '#dominio/lenguaje-l/taller/comparar.ts';
import { extraer, haciaFuera, type ProgramaEnHojas, type Renglon } from '#dominio/lenguaje-l/taller/hojas.ts';
import type { NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { buscar } from '#dominio/lenguaje-l/tablas.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import type { AccionDeTaller, EstadoDeTaller, Senalado } from './estado.ts';
import type { Observacion } from './simulacion.ts';
import { decirPapel, decirSiCambia, enUnaLinea, TITULOS } from './textos.ts';

/** Las letras que caben a lo ancho en cada clase de página. Las dos se dibujan, y la hoja de estilos deja ver una. */
const ANCHOS = { ancha: 50, estrecha: 30 } as const;
type Pagina = keyof typeof ANCHOS;
const PAGINAS = ['ancha', 'estrecha'] as const satisfies readonly Pagina[];

interface PropsDeTrozo {
  readonly estado: EstadoDeTaller;
  readonly observacion: Observacion;
  readonly hojas: readonly NombreDeHoja[];
  readonly cambios: ReadonlyMap<NombreDeHoja, Cambio>;
  readonly hacer: Dispatch<AccionDeTaller>;
}

export function Trozo(props: PropsDeTrozo): ReactElement {
  const { estado, hojas } = props;
  const { programa, elegido, senalado } = estado;
  const lugar = programa.arbol.get(elegido);
  return (
    <>
      <p className="tl-elegido">
        <code>{lugar === undefined ? '' : enUnaLinea(trozoDe(programa.texto, lugar.nodo.tramo), 60)}</code>
      </p>
      <p className="tl-nota" aria-live="polite">
        {senalado === null || senalado.glosa === '' ? (
          <LoQueVale {...props} />
        ) : (
          <>
            <code className="tl-senalada">{senalado.codigo}</code> <Marcado texto={senalado.glosa} />
          </>
        )}
      </p>
      {hojas.includes('fichas') && (
        <Tira cual="fichas" {...props}>
          <Fichas {...props} />
        </Tira>
      )}
      {hojas.includes('arbol') && (
        <Tira cual="arbol" {...props}>
          {PAGINAS.map((pagina) => (
            <Arbol key={pagina} pagina={pagina} {...props} />
          ))}
        </Tira>
      )}
    </>
  );
}

/** Lo que se cuenta de una pieza del árbol: qué es y, al margen, su tipo. */
const comoNodo = (programa: ProgramaEnHojas, cual: number): Renglon | undefined =>
  programa
    .hoja('arbol')
    .flatMap(({ renglones }) => renglones)
    .find(({ nodo }) => nodo === cual);

/** Tienen un tipo, pero no se calculan: solo se declaran. */
const SE_DECLARAN: ReadonlySet<string> = new Set(['funcion', 'regla', 'parametro', 'campo-declarado']);

/** Qué es el trozo y cuánto ha dado en este paso con la partícula que se sigue. */
function LoQueVale({ estado, observacion }: PropsDeTrozo): ReactElement {
  const { programa, elegido, siguiendo } = estado;
  const suyo = comoNodo(programa, elegido);
  const visto = observacion.seguimiento.valores.get(elegido);
  if (suyo === undefined) return <></>;
  // Lo que no es una expresión no tiene tipo ni vale nada.
  if (suyo.margen === '') return <Marcado texto={suyo.glosa} />;
  return (
    <>
      <Marcado texto={suyo.glosa} />{' '}
      {visto === undefined
        ? !SE_DECLARAN.has(buscar(programa.arbol, elegido).nodo.clase) &&
          `En este paso, la partícula ${siguiendo} no pasa por aquí.`
        : // De una estructura, de una función o de nada no se dice cuánto vale: basta con el tipo.
          typeof visto.valor !== 'object' && (
            <>
              En la partícula {siguiendo} vale <b className="tl-dato">{escribirCorto(visto.valor)}</b>
              {visto.veces > 1 && `, la última de ${visto.veces} veces`}.
            </>
          )}{' '}
      Su tipo es <code>{suyo.margen}</code>.
    </>
  );
}

/** Una etapa cosida al hilo, con su nombre y si se ha enterado del cambio. */
function Tira({
  cual,
  estado: { programa, original, elegido },
  cambios,
  children,
}: PropsDeTrozo & { readonly cual: 'fichas' | 'arbol'; readonly children: ReactNode }): ReactElement {
  const cambio = cambios.get(cual) ?? SIN_CAMBIOS;
  const { renglones } = useMemo(() => extraer(programa, cual, elegido), [programa, cual, elegido]);
  const seVen = renglones.filter(({ id }) => cambio.nuevas.has(id)).length;
  return (
    <div className="tl-tira" role="group" aria-label={TITULOS[cual]} data-hoja={cual}>
      <p className="tl-titulo">{TITULOS[cual]}</p>
      <div className="tl-hoja">{children}</div>
      {programa.texto !== original.texto && (
        <p className="tl-cambia" data-cambia={cambio.nuevas.size + cambio.quitadas > 0}>
          {decirSiCambia(cambio, seVen)}
        </p>
      )}
    </div>
  );
}

const alSenalar = (
  hacer: Dispatch<AccionDeTaller>,
  que: Senalado,
): Readonly<Record<'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur', () => void>> => {
  const senalar = (): void => {
    hacer({ tipo: 'senalar', que });
  };
  const dejar = (): void => {
    hacer({ tipo: 'senalar', que: null });
  };
  return { onPointerEnter: senalar, onPointerLeave: dejar, onFocus: senalar, onBlur: dejar };
};

/** El recuadro de una ficha y el hueco que la separa de la siguiente, en letras. */
const RECUADRO = 2.5;
/** El «…» que se pone detrás cuando no caben todas. */
const PUNTOS = 2;
function cuantasCaben(fichas: readonly Renglon[], letras: number): number {
  let ocupado = 0;
  let conPuntos = 0;
  for (const [lugar, { texto }] of fichas.entries()) {
    ocupado += Array.from(texto).length + RECUADRO;
    if (ocupado <= letras - PUNTOS) conPuntos = lugar + 1;
    if (ocupado > letras) return conPuntos;
  }
  return fichas.length;
}

/** Las que caben en un renglón. Si faltan, lo dice un «…»: están todas en el programa. */
function Fichas({ estado, cambios, hacer }: PropsDeTrozo): ReactElement {
  const { programa, elegido, senalado } = estado;
  const { renglones } = useMemo(() => extraer(programa, 'fichas', elegido), [programa, elegido]);
  const nuevas = cambios.get('fichas')?.nuevas;
  const caben = (pagina: Pagina): number => cuantasCaben(renglones, ANCHOS[pagina]);
  return (
    <ol className="tl-fichas">
      {renglones.slice(0, caben('ancha')).map(({ id, nodo, texto, glosa }, lugar) => (
        <li key={id} data-solo={lugar < caben('estrecha') ? undefined : 'ancha'}>
          <button
            type="button"
            className="tl-ficha-de-l"
            data-nueva={nuevas?.has(id)}
            data-encendida={senalado?.nodo === nodo}
            onClick={() => {
              hacer({ tipo: 'elegir', nodo });
            }}
            {...alSenalar(hacer, { nodo, codigo: texto, glosa })}
          >
            <code>{texto}</code>
          </button>
        </li>
      ))}
      {PAGINAS.map(
        (pagina) =>
          caben(pagina) < renglones.length && (
            <li key={pagina} data-solo={pagina} className="tl-siguen">
              … <span className="tl-oculto">y {renglones.length - caben(pagina)} fichas más</span>
            </li>
          ),
      )}
    </ol>
  );
}

const PISOS = 2;

function Arbol({
  pagina,
  estado,
  observacion,
  cambios,
  hacer,
}: PropsDeTrozo & { readonly pagina: Pagina }): ReactElement {
  const { programa, elegido, senalado } = estado;
  const { arbol, texto } = programa;
  const piezas = useMemo(() => {
    const medidas: Medidas = { letras: ANCHOS[pagina], pisos: PISOS };
    return recortarArbol(texto, arbol, elegido, medidas);
  }, [texto, arbol, elegido, pagina]);
  const [raiz] = piezas;
  const suyo = arbol.get(elegido)?.nodo.tramo;
  // El primero de los que lo contienen que ocupa más sitio que él: es a lo que se sube.
  const fuera = Array.from(haciaFuera(arbol, elegido)).find(
    ({ nodo: { tramo } }) =>
      suyo !== undefined && (tramo.inicio.indice < suyo.inicio.indice || tramo.fin.indice > suyo.fin.indice),
  );
  if (raiz === undefined) return <></>;
  const porNodo = new Map(piezas.map((pieza) => [pieza.nodo, pieza]));
  const hilos = piezas.flatMap(({ nodo, x, padre }) => {
    const suya = padre === null ? undefined : porNodo.get(padre);
    return suya === undefined ? [] : [{ nodo, d: `M${suya.x} 0C${suya.x} .5 ${x} .5 ${x} 1` }];
  });
  const medidas: CSSProperties & Readonly<Record<'--letras', number>> = { '--letras': raiz.ancho };
  const nuevas = cambios.get('arbol')?.nuevas;
  const dibujar = ({ nodo, texto: rotulo, plegada, x, papel }: Pieza): ReactElement => {
    const visto = observacion.seguimiento.valores.get(nodo);
    const glosa = decirPapel(papel) ?? comoNodo(programa, nodo)?.glosa ?? '';
    return (
      <button
        key={nodo}
        type="button"
        className="tl-pieza"
        data-plegada={plegada}
        data-nueva={nuevas?.has(`nodo-${nodo}`)}
        data-encendida={senalado?.nodo === nodo}
        style={{ insetInlineStart: `${(100 * x) / raiz.ancho}%` }}
        onClick={() => {
          hacer({ tipo: 'elegir', nodo });
        }}
        {...alSenalar(hacer, { nodo, codigo: rotulo, glosa })}
      >
        <code>{rotulo}</code>
        <span className="tl-dato">{visto === undefined ? '' : escribirCorto(visto.valor)}</span>
      </button>
    );
  };
  return (
    <div className="tl-arbol" data-solo={pagina} style={medidas}>
      <p className="tl-fuera">
        {fuera !== undefined && (
          <button
            type="button"
            style={{ insetInlineStart: `${(100 * raiz.x) / raiz.ancho}%` }}
            onClick={() => {
              hacer({ tipo: 'elegir', nodo: fuera.nodo.id });
            }}
          >
            <span className="tl-oculto">Subir a </span>
            <code>{rotuloDe(fuera.nodo)}</code>
          </button>
        )}
      </p>
      <div className="tl-piso">{piezas.filter(({ piso }) => piso === 0).map(dibujar)}</div>
      <svg viewBox={`0 0 ${raiz.ancho} 1`} preserveAspectRatio="none" aria-hidden="true">
        {hilos.map(({ nodo, d }) => (
          <path key={nodo} d={d} />
        ))}
      </svg>
      <div className="tl-piso">{piezas.filter(({ piso }) => piso === 1).map(dibujar)}</div>
    </div>
  );
}
