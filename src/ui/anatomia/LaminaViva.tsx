/**
 * Una lámina tal como llega al navegador: el dibujo, los hilos que lo recorren y lo que se cuenta de cada
 * pieza. Se compone al construir y no lleva JavaScript.
 *
 * Es una página impresa. En papel y sin JavaScript se lee entera: cada pieza tiene su número en el dibujo
 * y su texto detrás. Con JavaScript, `<anatomia-viva>` toma los datos de este mismo HTML (nada se envía
 * dos veces) y deja escrito junto al dibujo solo lo de la pieza que se ha tocado. Lo demás sigue en el
 * documento para quien lo lee con un lector de pantalla.
 */
import type { CSSProperties } from 'react';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { Caso, Cuantos, Pieza, Recorrido, Tramo, Vinculo } from '#dominio/anatomia/anatomia.ts';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { LECTURAS } from '#dominio/anatomia/relacion.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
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
  /** La biblioteca: de ella sale el título de cada obra que se cita. */
  readonly obras: Obras;
}

/** Las obras por su identificador, que es para nosotros. Quien lee ve el título. */
export type Obras = ReadonlyMap<string, { readonly titulo: string }>;

interface PropsDeCita {
  readonly cita: Cita;
  readonly raiz: string;
  readonly obras: Obras;
}

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

function Fuente({ cita, raiz, obras }: PropsDeCita) {
  return (
    <span className="fuente">
      <a href={direccionDe(`recurso:${cita.recurso}`, raiz)}>
        <cite>{obras.get(cita.recurso)?.titulo ?? 'La obra citada'}</cite>
      </a>
      , <Marcado texto={cita.lugar} />
    </span>
  );
}

/** Solo el apartado: la obra se nombra una vez, al pie de la ficha y en las fuentes de la lámina. */
function Lugar({ cita, raiz, obras }: PropsDeCita) {
  return (
    <a
      className="fuente fuente--lugar"
      href={direccionDe(`recurso:${cita.recurso}`, raiz)}
      title={obras.get(cita.recurso)?.titulo}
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

function Casos({ casos, ...resto }: Omit<PropsDeCita, 'cita'> & { readonly casos: readonly Caso[] }) {
  return (
    <dl className="ficha__casos">
      {casos.map(({ cuando, pasa, cita }) => (
        <div key={cuando} className="caso">
          <dt>
            <Marcado texto={cuando} />
          </dt>
          <dd>
            <Marcado texto={pasa} />
            {cita === undefined ? null : <Lugar cita={cita} {...resto} />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface ContextoDeFicha {
  readonly lamina: LaminaCompuesta['lamina'];
  readonly indice: ReturnType<typeof indexarAnatomia>;
  readonly entrantes: LaminaCompuesta['entrantes'];
  readonly raiz: string;
  readonly obras: Obras;
  readonly ancla: (id: string) => string;
  readonly numeroDe: (id: string) => number;
  readonly nombreDe: (id: string, enLamina: string | null) => string;
  readonly enlaceA: (id: string, enLamina: string | null) => string;
}

/** Dentro de qué está la pieza. Cada palabra lleva a esa pieza, y la primera, al dibujo entero. */
function Camino({ pieza, contexto }: { readonly pieza: Pieza; readonly contexto: ContextoDeFicha }) {
  const { indice, ancla } = contexto;
  return (
    <p className="ficha__camino">
      <button type="button" data-mando="todo">
        Toda la lámina
      </button>
      {[...indice.ancestros(pieza.id)].reverse().map(({ id, nombre }) => (
        <span key={id}>
          {' › '}
          <a href={`#${ancla(id)}`} data-ir={id}>
            <Marcado texto={nombre} />
          </a>
        </span>
      ))}
    </p>
  );
}

function Ficha({ pieza, contexto }: { readonly pieza: Pieza; readonly contexto: ContextoDeFicha }) {
  const { lamina, indice, entrantes, raiz, obras, ancla, numeroDe, nombreDe, enlaceA } = contexto;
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
      <Camino pieza={pieza} contexto={contexto} />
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
        {pieza.casos === undefined ? null : <Casos casos={pieza.casos} raiz={raiz} obras={obras} />}
        <p className="ficha__sin-ella" data-sin-texto={pieza.sinElla === undefined ? '' : undefined}>
          <button type="button" data-mando="quitar" data-pieza-del-mando={pieza.id} aria-pressed="false">
            {pieza.sinElla === undefined ? '¿Y si faltara?' : 'Si faltara.'}
          </button>{' '}
          {pieza.sinElla === undefined ? null : <Marcado texto={pieza.sinElla} />}
          <span className="ficha__consecuencia" aria-hidden="true" hidden />
        </p>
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
                  {cifra.cita === undefined ? null : <Lugar cita={cifra.cita} raiz={raiz} obras={obras} />}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {partes.length === 0 ? null : (
          <div className="ficha__lista ficha__partes">
            <p>
              <button type="button" data-mando="abrir" data-pieza-del-mando={pieza.id}>
                {partes.length === 1 ? 'Dentro hay una pieza' : `Dentro hay ${String(partes.length)} piezas`}
              </button>
            </p>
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
            <p>Con qué está unida</p>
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
        <p className="ficha__pie">
          <span className="ficha__clase" data-categoria={pieza.categoria} title={clase.significa}>
            {clase.etiqueta}
          </span>
          {pieza.cita === undefined ? null : (
            <>
              {' · '}
              <Fuente cita={pieza.cita} raiz={raiz} obras={obras} />
            </>
          )}
        </p>
      </div>
    </li>
  );
}

/** La lámina en el papel: el dibujo y una línea debajo que dice lo que se está viendo. */
function Plancha({ estampa }: { readonly estampa: Estampa }) {
  const estilo: CSSProperties & Readonly<Record<'--ancho-minimo', string>> = {
    '--ancho-minimo': `${String(estampa.anchoMinimo)}px`,
  };
  return (
    <div className="lamina__plancha">
      <div
        className="lamina__dibujo"
        style={estilo}
        role="group"
        aria-label={`Dibujo: ${enLlano(estampa.titulo)}`}
      >
        {estampa.nodo}
      </div>
      <p className="lamina__estado">
        <span aria-live="polite" />{' '}
        <button type="button" data-mando="reponer" hidden>
          Devolver las piezas a su sitio
        </button>
      </p>
    </div>
  );
}

/**
 * Un proceso contado sobre el dibujo: una línea con sus paradas numeradas. Al tocar una se escribe lo que
 * pasa en ella. En papel es la lista entera.
 */
function Hilo({ recorrido }: { readonly recorrido: Recorrido }) {
  return (
    <div className="hilo" data-recorrido={recorrido.id}>
      <h3 className="hilo__titulo">
        <Marcado texto={recorrido.titulo} />
      </h3>
      <ol className="hilo__paradas">
        {recorrido.pasos.map(({ pieza, texto }, i) => (
          <li key={i} data-pieza={pieza}>
            <button type="button" className="hilo__numero" data-mando="parada" data-parada={i}>
              {i + 1}
            </button>{' '}
            <span className="hilo__texto">
              <Marcado texto={texto} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function LaminaViva({ compuesta, modo, raiz, ajenas, obras }: PropsLaminaViva) {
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
  const contexto: ContextoDeFicha = {
    lamina,
    indice,
    entrantes,
    raiz,
    obras,
    ancla,
    numeroDe,
    nombreDe,
    enlaceA,
  };
  const Titulo = modo === 'pagina' ? 'h1' : 'span';

  const piezas = (
    <ol className="lamina__piezas" aria-label={`Piezas de «${enLlano(lamina.titulo)}»`}>
      {ordenadas.map((pieza) => (
        <Ficha key={pieza.id} pieza={pieza} contexto={contexto} />
      ))}
    </ol>
  );
  const hilos = lamina.recorridos.map((recorrido) => <Hilo key={recorrido.id} recorrido={recorrido} />);

  return (
    <figure className="lamina" data-lamina={lamina.id} data-modo={modo} aria-labelledby={titulo}>
      <figcaption className="lamina__cabecera">
        <Titulo className="lamina__titulo" id={titulo}>
          <Marcado texto={lamina.titulo} />
        </Titulo>
        <span className="lamina__pregunta">
          <Marcado texto={lamina.pregunta} />
        </span>
      </figcaption>
      {estampa === null ? (
        <p className="lamina__sin-dibujo">
          Esta lámina todavía no está dibujada. Aquí están sus {lamina.piezas.length} piezas.
        </p>
      ) : (
        <Plancha estampa={estampa} />
      )}
      {/* Sin dibujo, en mitad de un capítulo, el texto de todas las piezas ocuparía varias páginas. */}
      {estampa === null && modo === 'incrustada' ? (
        <details className="lamina__plegada">
          <summary>Qué es cada pieza</summary>
          {hilos}
          {piezas}
        </details>
      ) : (
        <>
          <section className="lamina__hilos" aria-label="Lo que se puede seguir en el dibujo">
            {hilos}
          </section>
          {piezas}
        </>
      )}
      <section className="lamina__limites" aria-label="Qué deja fuera y de dónde sale">
        <p className="lamina__apartado">Qué deja fuera</p>
        {lamina.omite.map((texto, i) => (
          <p key={i}>
            <Marcado texto={texto} />
          </p>
        ))}
        <p className="lamina__fuentes">
          {lamina.fuentes.map((cita, i) => (
            <Fuente key={i} cita={cita} raiz={raiz} obras={obras} />
          ))}
        </p>
      </section>
    </figure>
  );
}
