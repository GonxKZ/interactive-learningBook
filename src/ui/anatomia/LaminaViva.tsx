/**
 * Una lámina entera tal como llega al navegador: el dibujo, la leyenda con la ficha completa de cada
 * pieza, los recorridos, lo que omite y sus fuentes. Se pinta al construir y no lleva JavaScript.
 *
 * Sin JavaScript, o en papel, se lee como un plano: cada pieza tiene su número en el dibujo y su ficha
 * en la leyenda. Con JavaScript, `<anatomia-viva>` toma estos mismos datos del HTML (nada se envía dos
 * veces) y convierte la leyenda en fichas que se abren al elegir una pieza.
 */
import type { CSSProperties } from 'react';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { Cuantos, Pieza, Tramo, Vinculo } from '#dominio/anatomia/anatomia.ts';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { LECTURAS, TIPOS_DE_RELACION } from '#dominio/anatomia/relacion.ts';
import type { Relacion, TipoDeRelacion } from '#dominio/anatomia/relacion.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';
import { FICHAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { Marcado } from '../texto/Marcado.tsx';
import type { LaminaCompuesta } from './componer-lamina.ts';
import { enLlano } from './en-llano.ts';
import type { Estampa } from './estampa.ts';

export interface PropsLaminaViva {
  readonly compuesta: LaminaCompuesta;
  /** En su página cada pieza tiene su ancla (`#indice`); dentro de un capítulo llevan delante el id de la lámina. */
  readonly modo: 'pagina' | 'incrustada';
  /** Carpeta en la que se publica el sitio. */
  readonly raiz: string;
  /** Nombre de cada pieza de otra lámina, por «lámina#pieza». */
  readonly ajenas: ReadonlyMap<string, string>;
}

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

function Fuente({ cita, raiz }: { readonly cita: Cita; readonly raiz: string }) {
  return (
    <cite className="fuente">
      <a href={direccionDe(`recurso:${cita.recurso}`, raiz)}>{cita.recurso}</a>,{' '}
      <Marcado texto={cita.lugar} />
    </cite>
  );
}

/** Solo el apartado: la obra se nombra una vez, al pie de la ficha y en las fuentes de la lámina. */
function Lugar({ cita, raiz }: { readonly cita: Cita; readonly raiz: string }) {
  return (
    <a
      className="fuente fuente--lugar"
      href={direccionDe(`recurso:${cita.recurso}`, raiz)}
      title={cita.recurso}
    >
      <Marcado texto={cita.lugar} />
    </a>
  );
}

/** Lo que se lee desde una pieza: «entrega datos a», o al revés, «recibe datos de». */
function verboDesde(vinculo: Vinculo, matices: LaminaCompuesta['lamina']['matices']): string {
  const { relacion, sentido } = vinculo;
  const matiz = matices?.find(({ id }) => id === relacion.matiz);
  const lectura = matiz ?? LECTURAS[relacion.tipo];
  return sentido === 'sale' ? lectura.directa : lectura.inversa;
}

/** Los datos de una relación, en atributos: el controlador reconstruye la anatomía con ellos. */
function datosDeRelacion(relacion: Relacion, numero: number): Record<`data-${string}`, string> {
  return {
    'data-relacion': String(numero),
    'data-tipo': relacion.tipo,
    'data-desde': relacion.desde,
    'data-hacia': relacion.hacia,
    ...(relacion.enLamina === undefined ? {} : { 'data-en-lamina': relacion.enLamina }),
    ...(relacion.matiz === undefined ? {} : { 'data-matiz': relacion.matiz }),
    ...(relacion.quorum === undefined
      ? {}
      : { 'data-grupo': relacion.quorum.grupo, 'data-minimo': String(relacion.quorum.minimo) }),
  };
}

/** «64 conjuntos × 8 vías × 64 bytes». */
const escribirCabida = (cabida: readonly Cuantos[]): string =>
  cabida.map(({ cuantos, de }) => `${numeroEscrito(cuantos)} ${de}`).join(' × ');

/** Los datos que un dibujo necesita y que el texto de la ficha no dice de una forma que se pueda leer. */
function datosDeMedida({ cabida, familia, ocupa }: Pieza): Record<`data-${string}`, string> {
  return {
    ...(familia === undefined ? {} : { 'data-cuantas': String(familia.cuantas) }),
    ...(cabida === undefined
      ? {}
      : { 'data-cabida': cabida.map(({ cuantos, de }) => `${String(cuantos)} ${de}`).join('|') }),
    ...(ocupa === undefined
      ? {}
      : {
          'data-regla': ocupa.regla,
          'data-desde': String(ocupa.desde),
          'data-hasta': String(ocupa.hasta),
        }),
  };
}

function Ocupa({ tramo: { regla, desde, hasta } }: { readonly tramo: Tramo }) {
  return (
    <div className="cifra">
      <dt>{conMayuscula(regla)}</dt>
      <dd className="cifra__valor">
        {desde === hasta ? String(desde) : `${String(desde)} a ${String(hasta)}`}
      </dd>
    </div>
  );
}

interface ContextoDeFicha {
  readonly lamina: LaminaCompuesta['lamina'];
  readonly indice: ReturnType<typeof indexarAnatomia>;
  readonly entrantes: LaminaCompuesta['entrantes'];
  readonly raiz: string;
  readonly ancla: (id: string) => string;
  readonly numeroDe: (id: string) => number;
  readonly nombreDe: (id: string, enLamina: string | null) => string;
  readonly enlaceA: (id: string, enLamina: string | null) => string;
}

function Ficha({ pieza, contexto }: { readonly pieza: Pieza; readonly contexto: ContextoDeFicha }) {
  const { lamina, indice, entrantes, raiz, ancla, numeroDe, nombreDe, enlaceA } = contexto;
  const partes = indice.partes(pieza.id);
  const propios = indice.vinculos(pieza.id);
  const ajenosQueLlegan = entrantes.get(pieza.id) ?? [];
  const clase = FICHAS_EPISTEMICAS[pieza.categoria];
  const cifras = pieza.cifras ?? [];
  return (
    <li
      className="ficha"
      id={ancla(pieza.id)}
      data-pieza={pieza.id}
      data-padre={pieza.padre ?? ''}
      data-numero={numeroDe(pieza.id)}
      {...datosDeMedida(pieza)}
      {...(pieza.abre === undefined
        ? {}
        : { 'data-abre': `${direccionDe(`lamina:${pieza.abre}`, raiz)}?desde=${lamina.id}` })}
    >
      <h3 className="ficha__titulo">
        <span className="ficha__numero">{numeroDe(pieza.id)}</span>{' '}
        <span className="ficha__nombre">
          <Marcado texto={pieza.nombre} />
        </span>
        {pieza.ingles === undefined ? null : (
          <>
            {' '}
            <span className="ficha__ingles" lang="en">
              {pieza.ingles}
            </span>
          </>
        )}
      </h3>
      <div className="ficha__cuerpo">
        <p className="ficha__que-es">
          <Marcado texto={pieza.queEs} />
        </p>
        <p>
          <strong className="ficha__rotulo">Por qué existe.</strong>{' '}
          <span className="ficha__por-que">
            <Marcado texto={pieza.porQue} />
          </span>
        </p>
        {pieza.sinElla === undefined ? null : (
          <p className="ficha__sin-ella">
            <strong className="ficha__rotulo">Sin ella.</strong> <Marcado texto={pieza.sinElla} />
          </p>
        )}
        {pieza.familia === undefined ? null : (
          <p className="ficha__familia">
            <strong className="ficha__rotulo">Hay {pieza.familia.cuantas} iguales.</strong> Se distinguen por{' '}
            <span className="ficha__se-distinguen">
              <Marcado texto={pieza.familia.seDistinguenPor} />
            </span>
            .
          </p>
        )}
        {pieza.detalle?.map((parrafo, i) => (
          <p key={i}>
            <Marcado texto={parrafo} />
          </p>
        ))}
        {pieza.cabida === undefined && pieza.ocupa === undefined && cifras.length === 0 ? null : (
          <dl className="ficha__cifras">
            {pieza.ocupa === undefined ? null : <Ocupa tramo={pieza.ocupa} />}
            {pieza.cabida === undefined ? null : (
              <div className="cifra">
                <dt>Dentro caben</dt>
                <dd className="cifra__valor">{escribirCabida(pieza.cabida)}</dd>
              </div>
            )}
            {cifras.map((cifra, i) => (
              <div key={i} className="cifra" data-categoria={cifra.categoria}>
                <dt>
                  <Marcado texto={cifra.nombre} />
                </dt>
                <dd>
                  <span className="cifra__valor">
                    <Marcado texto={cifra.valor} />
                  </span>
                  {cifra.matiz === undefined ? null : (
                    <span className="cifra__matiz">
                      , <Marcado texto={cifra.matiz} />
                    </span>
                  )}
                  {cifra.categoria === pieza.categoria ? null : (
                    <span className="cifra__clase">{FICHAS_EPISTEMICAS[cifra.categoria].etiqueta}</span>
                  )}
                  {cifra.cita === undefined ? null : <Lugar cita={cifra.cita} raiz={raiz} />}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {partes.length === 0 ? null : (
          <div className="ficha__lista ficha__partes">
            <p className="ficha__rotulo">Sus partes</p>
            <ul>
              {partes.map((parte) => (
                <li key={parte.id}>
                  <a href={`#${ancla(parte.id)}`} data-ir={parte.id}>
                    <span className="ficha__numero">{numeroDe(parte.id)}</span>{' '}
                    <Marcado texto={parte.nombre} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {propios.length + ajenosQueLlegan.length === 0 ? null : (
          <div className="ficha__lista ficha__vinculos">
            <p className="ficha__rotulo">Con qué se relaciona</p>
            <ul>
              {propios.map((vinculo) => (
                <li
                  key={`${vinculo.sentido}-${String(lamina.relaciones.indexOf(vinculo.relacion))}`}
                  className="vinculo-en-ficha"
                  data-sentido={vinculo.sentido}
                  {...datosDeRelacion(vinculo.relacion, lamina.relaciones.indexOf(vinculo.relacion))}
                >
                  <span className="vinculo-en-ficha__verbo">
                    {conMayuscula(verboDesde(vinculo, lamina.matices))}
                  </span>{' '}
                  <a
                    href={enlaceA(vinculo.otra, vinculo.lamina)}
                    data-ir={vinculo.lamina === null ? vinculo.otra : undefined}
                  >
                    <Marcado texto={nombreDe(vinculo.otra, vinculo.lamina)} />
                  </a>
                  {vinculo.lamina === null ? null : (
                    <span className="vinculo-en-ficha__otra"> (en otra lámina)</span>
                  )}
                  .{' '}
                  <span className="vinculo-en-ficha__explicacion">
                    <Marcado texto={vinculo.relacion.explicacion} />
                  </span>
                </li>
              ))}
              {ajenosQueLlegan.map((vinculo, i) => (
                <li
                  key={`ajeno-${String(i)}`}
                  className="vinculo-en-ficha"
                  data-sentido="llega"
                  data-ajeno=""
                >
                  <span className="vinculo-en-ficha__verbo">
                    {conMayuscula(LECTURAS[vinculo.relacion.tipo].inversa)}
                  </span>{' '}
                  <a href={enlaceA(vinculo.otra, vinculo.lamina)}>
                    <Marcado texto={nombreDe(vinculo.otra, vinculo.lamina)} />
                  </a>
                  <span className="vinculo-en-ficha__otra"> (en otra lámina)</span>.{' '}
                  <Marcado texto={vinculo.relacion.explicacion} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {pieza.abre === undefined ? null : (
          <p className="ficha__abre">
            <a href={direccionDe(`lamina:${pieza.abre}`, raiz)}>Verla por dentro en su propia lámina</a>
          </p>
        )}
        <p className="ficha__acciones">
          {partes.length === 0 ? null : (
            <button
              type="button"
              className="lamina__boton"
              data-mando="abrir"
              data-pieza-del-mando={pieza.id}
            >
              Ver sus partes
            </button>
          )}
          <button
            type="button"
            className="lamina__boton"
            data-mando="quitar"
            data-pieza-del-mando={pieza.id}
            aria-pressed="false"
          >
            ¿Y si no estuviera?
          </button>
        </p>
        <p className="ficha__consecuencia" aria-hidden="true" hidden />
        <p className="ficha__pie">
          <span className="ficha__clase" data-categoria={pieza.categoria} title={clase.significa}>
            {clase.etiqueta}
          </span>
          {pieza.cita === undefined ? null : (
            <>
              {' · '}
              <Fuente cita={pieza.cita} raiz={raiz} />
            </>
          )}
        </p>
      </div>
    </li>
  );
}

interface PropsMesa {
  readonly lamina: Lamina;
  readonly estampa: Estampa;
  readonly verbos: readonly TipoDeRelacion[];
}

interface PropsMandoDelPaso {
  readonly orden: 'anterior' | 'siguiente' | 'terminar';
  readonly trazo: string;
  readonly children: string;
}

/** Un botón del paso. Donde no caben las palabras se ve su dibujo, y las palabras siguen siendo su nombre. */
function MandoDelPaso({ orden, trazo, children }: PropsMandoDelPaso) {
  return (
    <button type="button" className="lamina__boton lamina__mando-del-paso" data-mando={orden}>
      <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
        <path d={trazo} fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <span>{children}</span>
    </button>
  );
}

/** El dibujo con sus mandos. */
function Mesa({ lamina, estampa, verbos }: PropsMesa) {
  const estilo: CSSProperties & Readonly<Record<'--ancho-minimo', string>> = {
    '--ancho-minimo': `${String(estampa.anchoMinimo)}px`,
  };
  return (
    <div className="lamina__mesa">
      <div className="lamina__mandos" role="toolbar" aria-label="Mandos de la lámina">
        <button type="button" className="lamina__boton" data-mando="salir" hidden>
          Volver al dibujo entero
        </button>
        {lamina.recorridos.map((recorrido) => (
          <button
            key={recorrido.id}
            type="button"
            className="lamina__boton"
            data-mando="recorrer"
            data-recorrido={recorrido.id}
            aria-pressed="false"
          >
            <Marcado texto={recorrido.titulo} />
          </button>
        ))}
        <button type="button" className="lamina__boton" data-mando="reponer" hidden>
          Reponer lo quitado
        </button>
        {verbos.length < 2 ? null : (
          <details className="lamina__filtro">
            <summary>Vínculos que se dibujan</summary>
            <div role="group" aria-label="Vínculos que se dibujan">
              {verbos.map((verbo) => (
                <label key={verbo}>
                  <input type="checkbox" defaultChecked data-verbo={verbo} /> {LECTURAS[verbo].directa}
                </label>
              ))}
            </div>
          </details>
        )}
      </div>
      <div className="lamina__paso" hidden>
        <p className="lamina__paso-numero" />
        <p className="lamina__paso-texto" aria-live="polite" />
        <div className="lamina__mandos-del-paso">
          <MandoDelPaso orden="anterior" trazo="M10 3 5 8l5 5">
            Paso anterior
          </MandoDelPaso>
          <MandoDelPaso orden="siguiente" trazo="m6 3 5 5-5 5">
            Paso siguiente
          </MandoDelPaso>
          <MandoDelPaso orden="terminar" trazo="m4 4 8 8m0-8-8 8">
            Terminar el recorrido
          </MandoDelPaso>
        </div>
      </div>
      <div
        className="lamina__dibujo"
        style={estilo}
        role="group"
        aria-label={`Dibujo: ${enLlano(estampa.titulo)}`}
      >
        {estampa.nodo}
      </div>
      <p className="lamina__estado" aria-live="polite" />
    </div>
  );
}

export function LaminaViva({ compuesta, modo, raiz, ajenas }: PropsLaminaViva) {
  const { lamina, estampa, numeros, entrantes } = compuesta;
  const indice = indexarAnatomia(lamina);
  const ancla = (id: string): string => (modo === 'pagina' ? id : `${lamina.id}--${id}`);
  const numeroDe = (id: string): number => numeros.get(id) ?? 0;
  const ordenadas = [...lamina.piezas].sort((a, b) => numeroDe(a.id) - numeroDe(b.id));
  const nombreDe = (id: string, enLamina: string | null): string =>
    enLamina === null ? (indice.pieza(id)?.nombre ?? id) : (ajenas.get(`${enLamina}#${id}`) ?? id);
  const enlaceA = (id: string, enLamina: string | null): string =>
    enLamina === null ? `#${ancla(id)}` : direccionDe(`pieza:${enLamina}#${id}`, raiz);
  const titulo = `${lamina.id}-titulo`;
  const verbos = TIPOS_DE_RELACION.filter((tipo) =>
    lamina.relaciones.some((relacion) => relacion.tipo === tipo && relacion.enLamina === undefined),
  );
  const contexto: ContextoDeFicha = { lamina, indice, entrantes, raiz, ancla, numeroDe, nombreDe, enlaceA };

  // Sin dibujo, en mitad de un capítulo, la leyenda entera ocuparía varias pantallas.
  const plegada = estampa === null && modo === 'incrustada';
  const leyenda = (
    <>
      <section className="lamina__leyenda" aria-label={`Piezas de «${enLlano(lamina.titulo)}»`}>
        <div className="lamina__hoja-asa" data-asa="">
          <button type="button" className="lamina__boton lamina__cerrar" data-mando="cerrar">
            Cerrar la ficha
          </button>
        </div>
        <h2 className="lamina__apartado">Piezas</h2>
        <ol className="leyenda">
          {ordenadas.map((pieza) => (
            <Ficha key={pieza.id} pieza={pieza} contexto={contexto} />
          ))}
        </ol>
      </section>
      <section className="lamina__recorridos" aria-label="Recorridos">
        <h2 className="lamina__apartado">Recorridos</h2>
        {lamina.recorridos.map((recorrido) => (
          <div key={recorrido.id} className="recorrido" data-recorrido={recorrido.id}>
            <h3 className="recorrido__titulo">
              <Marcado texto={recorrido.titulo} />
            </h3>
            <ol className="recorrido__pasos">
              {recorrido.pasos.map((paso, i) => (
                <li key={i} data-pieza={paso.pieza}>
                  <Marcado texto={paso.texto} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <section className="lamina__limites" aria-label="Qué deja fuera y de dónde sale">
        <h2 className="lamina__apartado">Qué deja fuera</h2>
        <ul>
          {lamina.omite.map((texto, i) => (
            <li key={i}>
              <Marcado texto={texto} />
            </li>
          ))}
        </ul>
        <h2 className="lamina__apartado">Fuentes</h2>
        <ul>
          {lamina.fuentes.map((cita, i) => (
            <li key={i}>
              <Fuente cita={cita} raiz={raiz} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );

  return (
    <figure className="lamina" data-lamina={lamina.id} data-modo={modo} aria-labelledby={titulo}>
      <figcaption className="lamina__cabecera">
        {modo === 'pagina' ? (
          <h1 className="lamina__titulo" id={titulo}>
            <Marcado texto={lamina.titulo} />
          </h1>
        ) : (
          <span className="lamina__titulo" id={titulo}>
            <Marcado texto={lamina.titulo} />
          </span>
        )}
        <span className="lamina__pregunta">
          <Marcado texto={lamina.pregunta} />
        </span>
      </figcaption>
      {estampa === null ? (
        <p className="lamina__sin-dibujo">
          Esta lámina todavía no está dibujada. Aquí están sus {lamina.piezas.length} piezas.
        </p>
      ) : (
        <Mesa lamina={lamina} estampa={estampa} verbos={verbos} />
      )}
      {plegada ? (
        <details className="lamina__plegada">
          <summary>Qué es cada pieza</summary>
          {leyenda}
        </details>
      ) : (
        leyenda
      )}
    </figure>
  );
}
