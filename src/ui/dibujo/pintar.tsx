/**
 * Pinta una escena compuesta como SVG. Se ejecuta al construir: el navegador recibe el SVG hecho y no
 * descarga React.
 *
 * Todo lo que depende del tema (tinta, papel, acento) sale de la hoja de estilos, así que el mismo SVG
 * vale para el tema claro, el oscuro y el papel. Los grosores se dividen por `--zoom`, que el
 * controlador de la lámina cambia al acercarse a una pieza: las líneas y sus puntas se ven igual de
 * finas a cualquier distancia, como en un plano.
 */
import type { CSSProperties, ReactNode } from 'react';
import { LETRA_MINIMA } from '#dominio/anatomia/camara.ts';
import { contiene } from '#dominio/anatomia/geometria.ts';
import { medidasDeMarca } from './componer.ts';
import { rotulosDe } from './escena.ts';
import type {
  CurvaEnEscena,
  ElementoDeEscena,
  Escena,
  FormaEnEscena,
  PiezaEnEscena,
  RotuloEnEscena,
  Trama,
  TrazoEnEscena,
} from './escena.ts';
import type { Caja, Punto } from '#dominio/anatomia/geometria.ts';
import type { Punta } from '#dominio/anatomia/trazado.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { TipoDeRelacion } from '#dominio/anatomia/relacion.ts';

/** Un vínculo entre piezas ya trazado al construir, que el controlador enseña cuando toca. */
export interface VinculoPintado {
  /** Pieza abierta desde la que se ve; `null` es el dibujo entero. */
  readonly vista: IdPieza | null;
  /** Posición de la relación en la anatomía. */
  readonly relacion: number;
  readonly tipo: TipoDeRelacion;
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  readonly puntos: readonly [Punto, Punto, ...Punto[]];
  readonly inicio: Punta;
  readonly fin: Punta;
  /** Verbo escrito junto a la línea, si cabe. */
  readonly verbo: RotuloEnEscena | null;
}

export interface PropsDibujo {
  readonly escena: Escena;
  /** Empieza los identificadores del SVG: dos dibujos en una misma página no comparten marcas. */
  readonly prefijo: string;
  readonly vinculos?: readonly VinculoPintado[];
}

type Estilo = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const redondo = (n: number): number => Math.round(n * 100) / 100;
const cajaComoTexto = ({ x, y, ancho, alto }: Caja): string => [x, y, ancho, alto].map(redondo).join(' ');
const puntosComoTexto = (puntos: readonly Punto[]): string =>
  puntos.map(({ x, y }) => `${redondo(x)},${redondo(y)}`).join(' ');

// — Tramas y puntas ———————————————————————————————————————————————————————————————————

/** Lado de la tesela de cada trama, en unidades del lienzo. */
const TESELA = 6;

function contenidoDeTrama(trama: Trama): ReactNode {
  const linea = (x1: number, y1: number, x2: number, y2: number, clave: string): ReactNode => (
    <line key={clave} className="trama__linea" x1={x1} y1={y1} x2={x2} y2={y2} />
  );
  switch (trama) {
    case 'diagonal':
    case 'diagonal-inversa':
    case 'horizontal':
    case 'vertical':
      return linea(0, 0, 0, TESELA, 'a');
    case 'cruzada':
      return [linea(0, 0, 0, TESELA, 'a'), linea(0, 0, TESELA, 0, 'b')];
    case 'puntos':
      return <circle className="trama__punto" cx={TESELA / 2} cy={TESELA / 2} r={0.7} />;
    case 'ladrillo':
      return [
        linea(0, 0, TESELA * 2, 0, 'a'),
        linea(0, TESELA, TESELA * 2, TESELA, 'b'),
        linea(0, 0, 0, TESELA, 'c'),
        linea(TESELA, TESELA, TESELA, TESELA * 2, 'd'),
      ];
    case 'lisa':
    case 'hundida':
    case 'acento':
      return null;
  }
}

const GIRO_DE_TRAMA: Readonly<Partial<Record<Trama, number>>> = {
  diagonal: 45,
  'diagonal-inversa': -45,
  horizontal: 90,
  cruzada: 45,
};

function Tramas({ prefijo, tramas }: { readonly prefijo: string; readonly tramas: ReadonlySet<Trama> }) {
  return [...tramas].flatMap((trama) => {
    const contenido = contenidoDeTrama(trama);
    if (contenido === null) return [];
    const giro = GIRO_DE_TRAMA[trama];
    const lado = trama === 'ladrillo' ? TESELA * 2 : TESELA;
    return [
      <pattern
        key={trama}
        id={`${prefijo}-trama-${trama}`}
        className={`trama trama--${trama}`}
        patternUnits="userSpaceOnUse"
        width={lado}
        height={lado}
        {...(giro === undefined ? {} : { patternTransform: `rotate(${giro})` })}
      >
        {contenido}
      </pattern>,
    ];
  });
}

/** Dibujo de cada punta en una caja de 10 × 10 con la punta en (10, 5), mirando a la derecha. */
function formaDePunta(punta: Exclude<Punta, 'ninguna'>): ReactNode {
  switch (punta) {
    case 'flecha':
      return <path className="punta punta--llena" d="M0,1 L10,5 L0,9 Z" />;
    case 'flecha-abierta':
      return <path className="punta punta--trazo" d="M1,1 L9,5 L1,9" />;
    case 'triangulo':
      return <path className="punta punta--hueca" d="M1,1 L9,5 L1,9 Z" />;
    case 'doble':
      return <path className="punta punta--llena" d="M0,1 L5,5 L0,9 Z M5,1 L10,5 L5,9 Z" />;
    case 'circulo':
      return <circle className="punta punta--llena" cx={6} cy={5} r={3.5} />;
    case 'circulo-abierto':
      return <circle className="punta punta--hueca" cx={6} cy={5} r={3.5} />;
    case 'rombo':
      return <path className="punta punta--llena" d="M0,5 L5,1.5 L10,5 L5,8.5 Z" />;
    case 'rombo-abierto':
      return <path className="punta punta--hueca" d="M1,5 L5.5,2 L10,5 L5.5,8 Z" />;
    case 'cuadro':
      return <rect className="punta punta--llena" x={3} y={2} width={6} height={6} />;
    case 'barra':
      return <path className="punta punta--trazo" d="M8,0 L8,10" />;
    case 'cruz':
      return <path className="punta punta--trazo" d="M4,1 L10,9 M4,9 L10,1" />;
  }
}

export const idDePunta = (prefijo: string, punta: Punta, acento: boolean): string =>
  `${prefijo}-punta-${punta}${acento ? '-acento' : ''}`;

function Puntas({ prefijo, puntas }: { readonly prefijo: string; readonly puntas: ReadonlySet<Punta> }) {
  return [...puntas].flatMap((punta) =>
    punta === 'ninguna'
      ? []
      : [false, true].map((acento) => (
          <marker
            key={`${punta}-${String(acento)}`}
            id={idDePunta(prefijo, punta, acento)}
            className={acento ? 'marca-de-punta marca-de-punta--acento' : 'marca-de-punta'}
            viewBox="0 0 10 10"
            refX={9}
            refY={5}
            markerWidth={6}
            markerHeight={6}
            orient="auto-start-reverse"
          >
            {formaDePunta(punta)}
          </marker>
        )),
  );
}

// — Elementos ———————————————————————————————————————————————————————————————————————————

const rellenoDe = (prefijo: string, trama: Trama): string | undefined =>
  trama === 'lisa' || trama === 'hundida' || trama === 'acento'
    ? undefined
    : `url(#${prefijo}-trama-${trama})`;

/**
 * Una forma son dos capas: el fondo, que se ilumina al señalar la pieza, y encima su trama, que no
 * cambia. Así una pieza rayada se ilumina igual que una lisa.
 */
function Forma({ forma, prefijo }: { readonly forma: FormaEnEscena; readonly prefijo: string }) {
  const clases = [
    'forma',
    `forma--${forma.trama}`,
    `linea--${forma.linea}`,
    ...(forma.dePieza ? ['forma--de-pieza'] : []),
  ].join(' ');
  const relleno = rellenoDe(prefijo, forma.trama);
  const { x, y, ancho, alto } = forma.caja;
  const geometria =
    forma.forma === 'elipse'
      ? {
          cx: redondo(x + ancho / 2),
          cy: redondo(y + alto / 2),
          rx: redondo(ancho / 2),
          ry: redondo(alto / 2),
        }
      : {
          x: redondo(x),
          y: redondo(y),
          width: redondo(ancho),
          height: redondo(alto),
          ...(forma.esquinas > 0 ? { rx: forma.esquinas } : {}),
        };
  const Etiqueta = forma.forma === 'elipse' ? 'ellipse' : 'rect';
  return (
    <>
      <Etiqueta className={clases} {...geometria} />
      {relleno === undefined ? null : <Etiqueta className="forma__trama" fill={relleno} {...geometria} />}
      {forma.linea === 'observacion' ? <Etiqueta className="forma__regla" {...geometria} /> : null}
    </>
  );
}

function Marca({ rotulo }: { readonly rotulo: RotuloEnEscena }) {
  const [primero] = rotulo.renglones;
  if (rotulo.numero === null || primero === undefined) return null;
  const marca = medidasDeMarca(rotulo.numero, rotulo.cuerpo);
  const { x, y } = rotulo.caja;
  // El globo se mete medio punto en su caja: así su borde no asoma fuera de lo que se comprobó.
  return (
    <g className="marca" aria-hidden="true">
      <rect
        className="marca__globo"
        x={redondo(x + 0.5)}
        y={redondo(y + 0.5)}
        width={redondo(marca.ancho - 1)}
        height={redondo(marca.alto - 1)}
        rx={redondo((marca.alto - 1) / 2)}
      />
      <text
        className="marca__numero"
        x={redondo(x + marca.ancho / 2)}
        y={redondo(primero.base)}
        fontSize={redondo(rotulo.cuerpo)}
        textAnchor="middle"
      >
        {rotulo.numero}
      </text>
    </g>
  );
}

/**
 * Lo que queda de un nombre que a este tamaño no se lee: su número, con el que se busca en la lista. Va fuera
 * del rótulo, que se esconde entero, y la hoja de estilos lo deja siempre a la misma letra en la pantalla.
 */
function NumeroSolo({ rotulo }: { readonly rotulo: RotuloEnEscena }) {
  if (rotulo.numero === null) return null;
  const { ancho, alto } = medidasDeMarca(rotulo.numero, LETRA_MINIMA);
  return (
    <g
      className="numero-solo"
      data-numero-de={rotulo.para ?? undefined}
      data-en-vez-de={redondo(rotulo.cuerpo)}
      transform={`translate(${redondo(rotulo.caja.x)} ${redondo(rotulo.caja.y)})`}
      aria-hidden="true"
    >
      <g className="numero-solo__marca">
        <rect className="marca__globo" width={redondo(ancho)} height={redondo(alto)} rx={redondo(alto / 2)} />
        <text
          className="marca__numero"
          x={redondo(ancho / 2)}
          y={redondo(alto / 2)}
          fontSize={LETRA_MINIMA}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {rotulo.numero}
        </text>
      </g>
    </g>
  );
}

function Rotulo({ rotulo }: { readonly rotulo: RotuloEnEscena }) {
  const estilo: Estilo = { '--cuerpo': redondo(rotulo.cuerpo) };
  return (
    <g
      className={`rotulo rotulo--${rotulo.clase} letra--${rotulo.letra}`}
      data-cuerpo={redondo(rotulo.cuerpo)}
      {...(rotulo.para === null ? {} : { 'data-para': rotulo.para })}
      style={estilo}
    >
      {rotulo.llamada === null ? null : (
        <line
          className="rotulo__llamada"
          x1={redondo(rotulo.llamada.desde.x)}
          y1={redondo(rotulo.llamada.desde.y)}
          x2={redondo(rotulo.llamada.hasta.x)}
          y2={redondo(rotulo.llamada.hasta.y)}
        />
      )}
      <Marca rotulo={rotulo} />
      {rotulo.renglones.map((renglon, i) => (
        <text
          key={i}
          x={redondo(renglon.x)}
          y={redondo(renglon.base)}
          fontSize={redondo(rotulo.cuerpo)}
          fontWeight={rotulo.peso}
          textAnchor={rotulo.ancla}
          textLength={redondo(renglon.ancho)}
          lengthAdjust="spacingAndGlyphs"
        >
          {renglon.texto}
        </text>
      ))}
    </g>
  );
}

function marcasDe(prefijo: string, inicio: Punta, fin: Punta, acento = false): Record<string, string> {
  return {
    ...(inicio === 'ninguna' ? {} : { markerStart: `url(#${idDePunta(prefijo, inicio, acento)})` }),
    ...(fin === 'ninguna' ? {} : { markerEnd: `url(#${idDePunta(prefijo, fin, acento)})` }),
  };
}

function Trazo({ trazo, prefijo }: { readonly trazo: TrazoEnEscena; readonly prefijo: string }) {
  const estilo: Estilo = { '--grosor': redondo(trazo.grosor) };
  const puntos = puntosComoTexto(trazo.puntos);
  return (
    <>
      <polyline
        className={`trazo trazo--${trazo.clase} linea--${trazo.linea}`}
        points={puntos}
        style={estilo}
        {...marcasDe(prefijo, trazo.inicio, trazo.fin)}
      />
      {trazo.linea === 'observacion' ? <polyline className="trazo__regla" points={puntos} /> : null}
    </>
  );
}

function Curva({ curva }: { readonly curva: CurvaEnEscena }) {
  const estilo: Estilo = { '--grosor': redondo(curva.grosor) };
  return <path className={`curva curva--${curva.clase} linea--${curva.linea}`} d={curva.d} style={estilo} />;
}

/**
 * Anchura del dibujo desde la que el número de una pieza cabe dentro de ella; por debajo la representa la que la
 * contiene. Una de primer nivel no tiene quién, y un nombre puesto fuera de su pieza no depende de lo que mida.
 */
export function anchoParaSuNumero(
  { id, caja, dentroDe, hijos }: PiezaEnEscena,
  lienzo: number,
): number | null {
  const nombre = rotulosDe(hijos).find(({ para, numero }) => para === id && numero !== null);
  if (dentroDe === null || nombre === undefined || nombre.numero === null) return null;
  if (!contiene(caja, nombre.caja)) return null;
  const { ancho, alto } = medidasDeMarca(nombre.numero, LETRA_MINIMA);
  const aLoAncho = ancho / (caja.x + caja.ancho - nombre.caja.x);
  const aLoAlto = alto / (caja.y + caja.alto - nombre.caja.y);
  return Math.ceil(lienzo * Math.max(aLoAncho, aLoAlto));
}

function Elementos({
  elementos,
  prefijo,
  lienzo,
}: {
  readonly elementos: readonly ElementoDeEscena[];
  readonly prefijo: string;
  /** Lo ancho que es el dibujo, en sus unidades. */
  readonly lienzo: number;
}) {
  const pintados = elementos.map((elemento, i) => {
    switch (elemento.tipo) {
      case 'forma':
        return <Forma key={i} forma={elemento} prefijo={prefijo} />;
      case 'rotulo':
        return <Rotulo key={i} rotulo={elemento} />;
      case 'trazo':
        return <Trazo key={i} trazo={elemento} prefijo={prefijo} />;
      case 'curva':
        return <Curva key={i} curva={elemento} />;
      case 'capa':
        return (
          <g key={i} className="capa" data-capa={elemento.nombre}>
            <Elementos elementos={elemento.hijos} prefijo={prefijo} lienzo={lienzo} />
          </g>
        );
      case 'pieza':
        return (
          <g
            key={i}
            className="pieza"
            data-pieza={elemento.id}
            data-nivel={elemento.nivel}
            data-caja={cajaComoTexto(elemento.caja)}
            data-cabe-desde={anchoParaSuNumero(elemento, lienzo) ?? undefined}
            {...(elemento.dentroDe === null ? {} : { 'data-dentro-de': elemento.dentroDe })}
          >
            <Elementos elementos={elemento.hijos} prefijo={prefijo} lienzo={lienzo} />
          </g>
        );
    }
  });
  // Los números, encima de todo lo demás: unas celdas pintadas después taparían el suyo.
  const numeros = elementos.filter((elemento) => elemento.tipo === 'rotulo');
  return (
    <>
      {pintados}
      {numeros.map((rotulo, i) => (
        <NumeroSolo key={i} rotulo={rotulo} />
      ))}
    </>
  );
}

/** De qué vínculo es algo. Lo llevan su línea y su verbo, que se pintan por separado y se encienden a la vez. */
const senasDe = ({ tipo, vista, relacion, desde, hacia }: VinculoPintado) => ({
  'data-vista': vista ?? '',
  'data-relacion': relacion,
  'data-tipo': tipo,
  'data-desde': desde,
  'data-hacia': hacia,
});

function Vinculo({ vinculo, prefijo }: { readonly vinculo: VinculoPintado; readonly prefijo: string }) {
  return (
    <g className={`vinculo vinculo--${vinculo.tipo}`} {...senasDe(vinculo)}>
      <polyline className="vinculo__toque" points={puntosComoTexto(vinculo.puntos)} />
      <polyline
        className="vinculo__linea"
        points={puntosComoTexto(vinculo.puntos)}
        {...marcasDe(prefijo, vinculo.inicio, vinculo.fin, true)}
      />
    </g>
  );
}

function Verbo({ vinculo }: { readonly vinculo: VinculoPintado }) {
  const { verbo } = vinculo;
  if (verbo === null) return null;
  const { x, y, ancho, alto } = verbo.caja;
  return (
    <g className={`verbo verbo--${vinculo.tipo}`} {...senasDe(vinculo)}>
      <rect
        className="verbo__fondo"
        x={redondo(x)}
        y={redondo(y)}
        width={redondo(ancho)}
        height={redondo(alto)}
        rx={redondo(alto / 2)}
      />
      <Rotulo rotulo={verbo} />
    </g>
  );
}

// — Dibujo ——————————————————————————————————————————————————————————————————————————————

function recoger(elementos: readonly ElementoDeEscena[], tramas: Set<Trama>, puntas: Set<Punta>): void {
  for (const elemento of elementos) {
    if (elemento.tipo === 'forma') tramas.add(elemento.trama);
    else if (elemento.tipo === 'trazo') {
      puntas.add(elemento.inicio);
      puntas.add(elemento.fin);
    } else if (elemento.tipo === 'pieza' || elemento.tipo === 'capa') recoger(elemento.hijos, tramas, puntas);
  }
}

/** Cuerpos distintos de los rótulos, de menor a mayor: deciden a qué anchura deja de leerse cada uno. */
export function cuerposDe(escena: Escena): readonly number[] {
  return [...new Set(rotulosDe(escena.elementos).map((rotulo) => redondo(rotulo.cuerpo)))].sort(
    (a, b) => a - b,
  );
}

export function Dibujo({ escena, prefijo, vinculos = [] }: PropsDibujo) {
  const tramas = new Set<Trama>();
  const puntas = new Set<Punta>();
  recoger(escena.elementos, tramas, puntas);
  for (const vinculo of vinculos) {
    puntas.add(vinculo.inicio);
    puntas.add(vinculo.fin);
  }
  const titulo = `${prefijo}-titulo`;
  const descripcion = `${prefijo}-descripcion`;
  const medidas: Estilo = {
    '--lienzo': `${String(redondo(escena.ancho))}px`,
    '--proporcion': (escena.ancho / escena.alto).toFixed(4),
  };
  return (
    <svg
      className="dibujo"
      style={medidas}
      viewBox={`0 0 ${redondo(escena.ancho)} ${redondo(escena.alto)}`}
      role="img"
      aria-labelledby={titulo}
      aria-describedby={descripcion}
      data-ancho={redondo(escena.ancho)}
      data-alto={redondo(escena.alto)}
    >
      <title id={titulo}>{escena.titulo}</title>
      <desc id={descripcion}>{escena.descripcion}</desc>
      <defs>
        <Tramas prefijo={prefijo} tramas={tramas} />
        <Puntas prefijo={prefijo} puntas={puntas} />
      </defs>
      <g className="dibujo__camara">
        <Elementos elementos={escena.elementos} prefijo={prefijo} lienzo={escena.ancho} />
        {vinculos.length === 0 ? null : (
          <g className="dibujo__vinculos" aria-hidden="true">
            {vinculos.map((vinculo, i) => (
              <Vinculo key={i} vinculo={vinculo} prefijo={prefijo} />
            ))}
            {/* Los verbos, cuando ya están todas las líneas: si no, la de uno cruzaría el de otro. */}
            {vinculos.map((vinculo, i) => (
              <Verbo key={i} vinculo={vinculo} />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
