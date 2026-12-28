import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { clasesDe, thompson } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import type { Automata, Lista } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import {
  conEspacios,
  escribir,
  escribirExpresion,
  leerExpresion,
} from '#dominio/instrumentos/ins-thompson-nfa-dfa/expresion.ts';
import { mesaDeThompson } from '#dominio/instrumentos/ins-thompson-nfa-dfa/instrumento.ts';
import {
  deCasilla,
  deFila,
  deTrozo,
  listasDe,
  luces,
  MAS_LETRAS,
  nombradosPor,
  nombreDeFila,
  valeLaFila,
} from '#dominio/instrumentos/ins-thompson-nfa-dfa/motor.ts';
import type {
  Accion,
  Casilla,
  Configuracion,
  Luces,
} from '#dominio/instrumentos/ins-thompson-nfa-dfa/motor.ts';
import { Cede, Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { letrasDe } from '#ui/instrumentos/formas/comun.ts';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { FICHA, LLENO, planoDe, PUNTO } from './plano.ts';
import type { Camino } from './plano.ts';

type Props = PropsDeVista<typeof mesaDeThompson>;
type ConPiezas = Pick<Props, 'estado' | 'pieza'>;

/** Lo que cabe: las filas y las columnas de la tabla, y lo que mide el autómata. */
const TOPE = { filas: 9, clases: 6, ancho: 340, alto: 140 } as const;

/**
 * La fila o la casilla en la que se ha fijado el lector. Mientras la mira, en el autómata se enciende lo suyo. Lo que
 * señala va antes que lo que ha elegido.
 */
function fijada({ estado: { filas }, pieza }: ConPiezas): number | Casilla | null {
  for (const marca of ['data-senalada', 'data-elegida'] as const) {
    const esEsa = (id: IdPieza): boolean => pieza(id)[marca] !== undefined;
    for (const [fila, { va }] of filas.entries()) {
      if (esEsa(deFila(fila))) return fila;
      const clase = va.findIndex((_, cual) => esEsa(deCasilla(fila, cual)));
      if (clase !== -1) return { fila, clase };
    }
  }
  return null;
}

/** La expresión, con lo último que se ha montado marcado, y el texto con la cuchilla por donde va la lectura. */
function Tira({ estado, pieza }: ConPiezas) {
  const { automata, montados, expresion, texto, leidas, filas, en } = estado;
  const montado = filas.length === 0 ? automata.trozos[montados - 1] : undefined;
  const { texto: escrita, trozo } = escribir(expresion, montado?.expresion ?? null);
  const [desde, hasta] = trozo ?? [escrita.length, escrita.length];
  const porLeer = texto.startsWith(leidas) ? texto.slice(leidas.length) : '';
  return (
    <p className="thompson-tira">
      <code>
        {conEspacios(escrita.slice(0, desde))}
        {hasta > desde && <mark>{conEspacios(escrita.slice(desde, hasta))}</mark>}
        {conEspacios(escrita.slice(hasta))}
      </code>
      <span data-parada={en === null && filas.length > 0 ? '' : undefined} {...pieza('texto')}>
        <b data-valor>{leidas === '' ? '\u200b' : conEspacios(leidas)}</b>
        <i aria-hidden />
        <span>{conEspacios(porLeer)}</span>
      </span>
    </p>
  );
}

/** La ficha de un paso que se da leyendo. Alrededor responde un cuadro en el que cabe el dedo. */
const Letras = ({ x, y, ancho, escrita }: NonNullable<Camino['ficha']>) => {
  const dedo = Math.max(ancho, 30);
  return (
    <>
      <rect className="thompson-dedo" x={x + (ancho - dedo) / 2} y={y - 5} width={dedo} height={FICHA + 10} />
      <rect className="thompson-letra" x={x} y={y} width={ancho} height={FICHA} rx={2} />
      <text x={x + ancho / 2} y={y + FICHA / 2 + 4.3}>
        {conEspacios(escrita)}
      </text>
    </>
  );
};

/** Cómo está un estado. A los que están de alguna de estas maneras se les ve el número, y los demás son un punto. */
type Luz = 'llega' | 'encendido' | 'parte' | 'nombrado';

/** El autómata. Lo que aún no se ha montado está a lápiz, en el sitio que le toca. */
function ElAutomata({ estado, pieza, luz }: ConPiezas & { readonly luz: Luces }) {
  const { automata, montados, filas, sinTabla } = estado;
  const { ancho, alto, estados, deQuien, caminos } = planoDe(automata);
  const montado = (trozo: number | null): boolean => trozo === null || trozo < montados;
  const { trozos } = automata;
  // Al montar, los que dice la frase. Y siempre, los dos del paso con letra que se esté tocando.
  const nombrados = [
    ...(filas.length === 0 ? nombradosPor(automata, montados - 1) : []),
    ...trozos.flatMap(({ expresion }, lugar) => {
      const { 'data-senalada': senalada, 'data-elegida': elegida } = pieza(deTrozo(lugar));
      const tocado = expresion.clase === 'letra' && (senalada ?? elegida) !== undefined;
      return tocado ? nombradosPor(automata, lugar) : [];
    }),
  ];
  const comoEsta = (cual: number): Luz | undefined => {
    if (luz.llegan.includes(cual)) return 'llega';
    if (luz.lista.includes(cual)) return 'encendido';
    if (luz.parte.includes(cual)) return 'parte';
    return nombrados.includes(cual) ? 'nombrado' : undefined;
  };
  /** Los que llevan de unos encendidos a otros, y los que se acaban de dar leyendo. */
  const seDa = (cual: number): boolean => {
    const paso = automata.pasos[cual];
    return paso?.clase === 'libre' ? luz.lista.includes(paso.de) : luz.dados.includes(cual);
  };
  const medidas: Medidas = { '--ancho': ancho, '--alto': alto };
  return (
    <svg
      className="thompson-automata"
      data-solo={sinTabla ? '' : undefined}

      style={medidas}
      viewBox={`0 0 ${String(ancho)} ${String(alto)}`}
      aria-label="El autómata"
    >
      {trozos.map(({ expresion }, lugar) => (
        <g
          key={lugar}
          className="thompson-trozo"
          data-montado={montado(lugar) ? '' : undefined}
          data-recien={filas.length === 0 && lugar === montados - 1 ? '' : undefined}
          {...(expresion.clase === 'letra' && montado(lugar) ? pieza(deTrozo(lugar)) : {})}
        >
          {caminos
            .filter(({ trozo }) => trozo === lugar)
            .map(({ paso, d, ficha, punta }) => (
              <g
                key={paso}
                data-clase={ficha === undefined ? 'libre' : 'letra'}
                data-dado={seDa(paso) ? '' : undefined}
              >
                <path d={d} />
                {punta !== undefined && <path className="thompson-punta" d={punta} />}
                {ficha !== undefined && <Letras {...ficha} />}
              </g>
            ))}
        </g>
      ))}
      {estados.map(({ x, y }, cual) => {
        const suya = comoEsta(cual);
        const radio = (suya === undefined ? PUNTO : LLENO) / 2 - 0.6;
        return (
          <g
            key={cual}
            className="thompson-estado"
            data-montado={montado(deQuien[cual] ?? null) ? '' : undefined}
            data-esta={suya}
          >
            {cual === automata.final && <circle className="thompson-final" cx={x} cy={y} r={radio + 2} />}
            <circle cx={x} cy={y} r={radio} />
            {suya !== undefined && (
              <text x={x} y={y + 3.9}>
                {cual}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Los números de una fila. Debajo va, sin que se vea, la lista más larga: así miden todas lo mismo. */
const Numeros = ({ lista, larga }: { readonly lista: Lista; readonly larga: Lista }) => (
  <span className="thompson-lista">
    <i aria-hidden>{larga.join(' ')}</i>
    <span>{lista.join(' ')}</span>
  </span>
);

/** Una fila por lista distinta. Las que faltan dejan su sitio rayado, sin decir cuántas son. */
function Tabla({
  estado,
  pieza,
  relacion,
  luz,
}: Pick<Props, 'relacion'> & ConPiezas & { readonly luz: Luces }) {
  const { automata, clases, filas, en } = estado;
  const listas = listasDe(automata, TOPE.filas) ?? filas.map(({ lista }) => lista);
  const larga = listas.reduce((una, otra) => (otra.join(' ').length > una.join(' ').length ? otra : una));
  const medidas: Medidas = {
    '--columnas': clases
      .map(({ escrita }) => `minmax(max(var(--dedo), ${String(letrasDe(escrita) * 0.52)}em), 1fr)`)
      .join(' '),
    '--cifras': larga.join('').length,
    '--numeros': larga.length,
  };
  return (
    <div className="thompson-tabla" style={medidas}>
      <p {...pieza('tabla')}>
        <small>está en</small>
        {clases.map(({ escrita }) => (
          <code key={escrita}>{conEspacios(escrita)}</code>
        ))}
        <small>¿vale?</small>
      </p>
      {filas.map((suya, fila) => {
        const vale = valeLaFila(estado, fila);
        return (
          <p
            key={fila}
            data-actual={en === fila ? '' : undefined}
            data-encendida={luz.fila === fila ? '' : undefined}
          >
            <span className="thompson-fila" {...pieza(deFila(fila))}>
              <b data-vale={vale ? '' : undefined}>{nombreDeFila(fila)}</b>
              <Numeros lista={suya.lista} larga={larga} />
            </span>
            {suya.va.map((va, clase) => (
              <span
                key={clase}
                data-valor
                data-casilla={va === undefined ? 'sin-mirar' : va === null ? 'nada' : 'va'}
                data-mirada={luz.casilla?.fila === fila && luz.casilla.clase === clase ? '' : undefined}
                {...pieza(deCasilla(fila, clase))}
                {...(typeof va === 'number' ? relacion(deCasilla(fila, clase), deFila(va)) : {})}
              >
                {va === undefined ? '\u00a0' : va === null ? '–' : nombreDeFila(va)}
              </span>
            ))}
            <small>{vale ? 'sí' : 'no'}</small>
          </p>
        );
      })}
      {filas.length < listas.length && (
        <div className="thompson-por-salir" aria-hidden>
          {listas.slice(filas.length).map((_, lugar) => (
            <p key={lugar}>
              <span className="thompson-fila">
                <b />
                <Numeros lista={[]} larga={larga} />
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const luz = luces(estado, fijada({ estado, pieza }));
  return (
    <Dibujo paso={paso} mira={luz.casilla === null ? '[data-actual]' : '[data-mirada]'}>
      <Tira estado={estado} pieza={pieza} />
      <div className="thompson-arriba banco__desliza" {...pieza('automata')}>
        <ElAutomata estado={estado} pieza={pieza} luz={luz} />
      </div>
      {estado.sinTabla !== true && (
        <Cede minimo={3}>
          <Tabla estado={estado} pieza={pieza} relacion={relacion} luz={luz} />
        </Cede>
      )}
    </Dibujo>
  );
}

/** Lo que no se puede dibujar aquí, dicho antes de empezar. */
function queLePasa(automata: Automata): string | null {
  const { ancho, alto } = planoDe(automata);
  if (ancho > TOPE.ancho || alto > TOPE.alto)
    return 'El autómata no cabe en la página. Prueba con una más corta.';
  const cuantas = clasesDe(automata).length;
  if (cuantas === 0) return 'Ahí no hay ninguna letra que leer.';
  if (cuantas > TOPE.clases) return 'Tiene demasiadas letras distintas para la tabla. Prueba con menos.';
  return listasDe(automata, TOPE.filas) === null
    ? `La tabla tendría más de ${String(TOPE.filas)} filas, y no cabe. Prueba con otra.`
    : null;
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'expresion',
    rotulo: 'La expresión',
    ayuda: 'Con letras, corchetes, paréntesis, `|`, `*`, `+` y `?`.',
    renglones: 1,
    leer: ({ expresion }) => escribirExpresion(expresion),
    poner: (con, valor) => {
      const leida = leerExpresion(valor.trim());
      if ('error' in leida) return leida;
      const error = queLePasa(thompson(leida.expresion));
      return error === null ? { ...con, expresion: leida.expresion } : { error };
    },
  },
  {
    clase: 'texto',
    id: 'texto',
    rotulo: 'El texto',
    renglones: 1,
    leer: ({ texto }) => texto,
    poner: (con, valor) =>
      Array.from(valor.trim()).length > MAS_LETRAS
        ? { error: 'Con doce letras basta.' }
        : { ...con, texto: valor.trim() },
  },
];

/** Con el autómata montado se puede leer cualquier letra de las que distingue, y volver a empezar. */
const acciones = ({ montados, automata, filas, en, clases, leidas }: Props['estado']): readonly Accion[] => {
  if (montados < automata.trozos.length || filas.length === 0) return [];
  const letras = clases.map(({ rango }): Accion => ({
    tipo: 'letra',
    letra: String.fromCodePoint(rango[0]),
  }));
  const cabeOtra = en !== null && Array.from(leidas).length < MAS_LETRAS;
  return [...(cabeOtra ? letras : []), ...(leidas === '' ? [] : [{ tipo: 'otra-vez' } as const])];
};

export default registrarVista(mesaDeThompson, {
  Vista,
  ajustes,
  ajustables: ['una-a-y-una-letra-detras'],
  acciones,
});
