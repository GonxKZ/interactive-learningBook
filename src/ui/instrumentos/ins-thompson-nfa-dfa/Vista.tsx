import { alcanza, avanza, thompson } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import type { Automata } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import { escribirExpresion, leerExpresion } from '#dominio/instrumentos/ins-thompson-nfa-dfa/expresion.ts';
import { mesaDeThompson } from '#dominio/instrumentos/ins-thompson-nfa-dfa/instrumento.ts';
import {
  deCasilla,
  deFila,
  deTrozo,
  filasDe,
  nombreDeFila,
  valeLaFila,
} from '#dominio/instrumentos/ins-thompson-nfa-dfa/motor.ts';
import type { Accion, Configuracion } from '#dominio/instrumentos/ins-thompson-nfa-dfa/motor.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { planoDe, PUNTO } from './plano.ts';

type Props = PropsDeVista<typeof mesaDeThompson>;

/** Las filas que caben, y lo que puede medir el autómata para que en un teléfono se lea. */
const TOPE = { filas: 8, ancho: 300, alto: 120 } as const;

/** La expresión, y el texto con la cuchilla por donde va la lectura. */
function Tira({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { expresion, texto, leidas, filas, en } = estado;
  const porLeer = texto.startsWith(leidas) ? texto.slice(leidas.length) : '';
  return (
    <p className="thompson-tira">
      <code>{escribirExpresion(expresion)}</code>
      <span data-parada={en === null && filas.length > 0 ? '' : undefined} {...pieza('texto')}>
        <b data-valor>{leidas === '' ? '\u200b' : leidas}</b>
        <i aria-hidden />
        <span>{porLeer}</span>
      </span>
    </p>
  );
}

/** El autómata. Lo que aún no se ha montado está a lápiz, en el sitio que le toca. */
function ElAutomata({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { automata, montados, filas, en, leidas } = estado;
  const { ancho, alto, estados, deQuien, caminos, cajas } = planoDe(automata);
  const lista = en === null ? [] : (filas[en]?.lista ?? []);
  // Los que han llegado leyendo la última letra. A los demás se ha ido después, por pasos libres.
  const letra = Array.from(leidas).at(-1);
  const deAntes =
    anterior === null || anterior.en === null || anterior.leidas === leidas
      ? null
      : anterior.filas[anterior.en];
  const llegan =
    letra === undefined || deAntes === null || deAntes === undefined
      ? []
      : avanza(automata, deAntes.lista, letra.codePointAt(0) ?? 0).llegan;
  const comoEsta = (cual: number): string | undefined => {
    if (!lista.includes(cual)) return undefined;
    return llegan.includes(cual) ? 'llega' : 'encendido';
  };
  const montado = (trozo: number | null): boolean => trozo === null || trozo < montados;
  return (
    <svg className="thompson-automata" viewBox={`-1 -1 ${ancho + 2} ${alto + 2}`} aria-label="El autómata">
      {cajas.map(({ x, y, ancho: suyo, alto: hondo }, i) => {
        // Uno detrás de otro no pone nada suyo, y su caja taparía las de dentro.
        const lugar = cajas.length - 1 - i;
        const caja = cajas[lugar] ?? { x, y, ancho: suyo, alto: hondo };
        return (
          <g
            key={lugar}
            className="thompson-trozo"
            data-montado={montado(lugar) ? '' : undefined}
            {...(montado(lugar) ? pieza(deTrozo(lugar)) : {})}
          >
            <rect x={caja.x} y={caja.y} width={caja.ancho} height={caja.alto} rx={3} />
            {caminos
              .filter(({ trozo }) => trozo === lugar)
              .map(({ paso, d, ficha }) => (
                <g key={paso} data-clase={ficha === undefined ? 'libre' : 'letra'}>
                  <path d={d} />
                  {ficha !== undefined && (
                    <>
                      <rect
                        className="thompson-letra"
                        x={ficha.x}
                        y={ficha.y}
                        width={ficha.ancho}
                        height={16}
                        rx={2}
                      />
                      <text x={ficha.x + ficha.ancho / 2} y={ficha.y + 11.5}>
                        {ficha.escrita}
                      </text>
                    </>
                  )}
                </g>
              ))}
          </g>
        );
      })}
      {estados.map(({ x, y }, cual) => (
        <g
          key={cual}
          className="thompson-estado"
          data-montado={montado(deQuien[cual] ?? null) ? '' : undefined}
          data-esta={comoEsta(cual)}
        >
          <circle cx={x} cy={y} r={PUNTO / 2 - 0.75} />
          {cual === automata.final && <circle className="thompson-final" cx={x} cy={y} r={PUNTO / 2 + 1.5} />}
        </g>
      ))}
    </svg>
  );
}

/** Una fila por lista distinta. Las que faltan tienen ya su sitio. */
function Tabla({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { automata, clases, filas, en } = estado;
  const total = filasDe(automata, TOPE.filas) ?? TOPE.filas;
  const medidas: Medidas = { '--clases': clases.length };
  return (
    <div className="thompson-tabla" style={medidas}>
      <p {...pieza('tabla')}>
        <small>está en</small>
        {clases.map(({ escrita }) => (
          <code key={escrita}>{escrita}</code>
        ))}
        <small>¿vale?</small>
      </p>
      {Array.from({ length: total }, (_, fila) => {
        const suya = filas[fila];
        if (suya === undefined) return <p key={fila} data-falta="" />;
        const vale = valeLaFila(estado, fila);
        return (
          <p key={fila} data-actual={en === fila ? '' : undefined}>
            <b data-vale={vale ? '' : undefined} {...pieza(deFila(fila))}>
              {nombreDeFila(fila)}
            </b>
            {suya.va.map((va, clase) => (
              <span
                key={clase}
                data-valor
                data-casilla={va === undefined ? 'sin-mirar' : va === null ? 'nada' : 'va'}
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
    </div>
  );
}

const Vista = ({ estado, anterior, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso} mira="[data-actual]">
    <div className="thompson">
      <Tira estado={estado} pieza={pieza} />
      <div className="thompson-arriba" {...pieza('automata')}>
        <ElAutomata estado={estado} anterior={anterior} pieza={pieza} />
      </div>
      <Tabla estado={estado} pieza={pieza} relacion={relacion} />
    </div>
  </Dibujo>
);

/** Lo que no se puede dibujar aquí, dicho antes de empezar. */
function queLePasa(automata: Automata): string | null {
  const { ancho, alto } = planoDe(automata);
  if (ancho > TOPE.ancho || alto > TOPE.alto)
    return 'El autómata no cabe en la página. Prueba con una más corta.';
  if (alcanza(automata, [automata.principio]).length === 0) return 'De ahí no sale nada.';
  return filasDe(automata, TOPE.filas) === null
    ? `La tabla tendría más de ${TOPE.filas} filas, y no cabe. Prueba con otra.`
    : null;
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'expresion',
    rotulo: 'La expresión',
    ayuda: 'Con letras, corchetes, paréntesis, |, *, + y ?.',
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
      Array.from(valor).length > 12 ? { error: 'Con doce letras basta.' } : { ...con, texto: valor.trim() },
  },
];

/** Con el autómata montado se puede leer cualquier letra de las que distingue, y volver a empezar. */
const acciones = ({ montados, automata, filas, en, clases, leidas }: Props['estado']): readonly Accion[] => {
  if (montados < automata.trozos.length || filas.length === 0) return [];
  const letras = clases.map(({ rango }): Accion => ({
    tipo: 'letra',
    letra: String.fromCodePoint(rango[0]),
  }));
  return [...(en === null ? [] : letras), ...(leidas === '' ? [] : [{ tipo: 'otra-vez' } as const])];
};

export default registrarVista(mesaDeThompson, {
  Vista,
  ajustes,
  ajustables: ['una-a-y-una-letra-detras'],
  acciones,
});
