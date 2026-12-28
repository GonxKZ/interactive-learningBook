import type { ReactNode } from 'react';
import { leeHasta } from '#dominio/instrumentos/ins-lexer-de-l/avance.ts';
import { mesaDelLexico } from '#dominio/instrumentos/ins-lexer-de-l/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-lexer-de-l/instrumento.ts';
import type { Ficha, ReglaLexica } from '#dominio/lenguaje-l/index.ts';
import { REGLAS_LEXICAS } from '#dominio/lenguaje-l/index.ts';
import { useAsomar } from '#ui/instrumentos/comun/asomar.ts';
import { Cede, Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDelLexico>;

/** Cuántas letras de un trozo se enseñan. */
const LETRAS = 14;
const enCorto = (texto: string): string => {
  const letras = Array.from(texto);
  return letras.length > LETRAS ? `${letras.slice(0, LETRAS - 1).join('')}…` : texto;
};

const DE_REGLA: Readonly<Record<ReglaLexica, string>> = {
  'palabra-reservada': 'reservada',
  'palabra-blanda': 'blanda',
  nombre: 'nombre',
  real: 'con decimales',
  entero: 'entero',
  texto: 'texto',
  simbolo: 'símbolo',
};

/** El programa con los cortes que ya se han hecho. Lo de detrás de la cuchilla está sin leer. */
function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { texto, cursor, fichas, errores } = estado;
  const hasta = (lugar: number): number => fichas[lugar]?.tramo.fin.indice ?? 0;
  const cortada = ({ lexema, regla, tramo }: Ficha, lugar: number): ReactNode =>
    regla === null ? null : (
      <span key={lugar}>
        {texto.slice(hasta(lugar - 1), tramo.inicio.indice)}
        <b
          className="corte-ficha"
          data-regla={regla}
          data-ultima={lugar === fichas.length - 1 ? '' : undefined}
        >
          {lexema}
        </b>
      </span>
    );
  return (
    <pre className="corte-programa">
      {fichas.map(cortada)}
      {texto.slice(hasta(fichas.length - 1), cursor.indice)}
      <i className="corte-cursor" data-actual="" {...pieza('cursor')} />
      <span className="corte-por-leer">{texto.slice(cursor.indice).trimEnd()}</span>
      {errores.length > 0 && (
        <span className="corte-errores">
          {errores.map(({ tramo }, i) => (
            <b key={i} {...pieza(`error-${i}`)}>
              ! {texto.slice(tramo.inicio.indice, tramo.fin.indice).slice(0, 8)}
            </b>
          ))}
        </span>
      )}
    </pre>
  );
}

/** Las fichas que han salido, en fila. Es lo que recibe la etapa siguiente. */
function Bandeja({ estado: { fichas }, paso, pieza }: Pick<Props, 'estado' | 'paso' | 'pieza'>) {
  const lista = useAsomar<HTMLOListElement>('[data-ultima]', paso);
  return (
    <ol ref={lista} className="corte-bandeja banco__desliza">
      {fichas.map(({ lexema, regla }, lugar) => (
        <li key={lugar}>
          <b
            className="corte-ficha"
            data-regla={regla ?? 'fin'}
            data-ultima={lugar === fichas.length - 1 ? '' : undefined}
            {...pieza(`ficha-${lugar}`)}
          >
            {regla === null ? 'fin' : enCorto(lexema)}
          </b>
        </li>
      ))}
    </ol>
  );
}

/**
 * Las siete reglas puestas sobre el mismo trozo de texto, en el orden en que ganan los empates: lo que cubre cada una, lo
 * que ha leído de más y ha tenido que devolver, y donde se ha quedado.
 */
function Reglas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { texto, candidatas, fichas } = estado;
  const desde = candidatas.length === 0 ? undefined : fichas.at(-1)?.tramo.inicio.indice;
  const renglon = desde === undefined ? '' : (texto.slice(desde).split('\n')[0] ?? '');
  return (
    <ol className="corte-reglas">
      {REGLAS_LEXICAS.map((regla, orden) => {
        const lugar = candidatas.findIndex((una) => una.regla === regla);
        const suya = candidatas[lugar];
        const cubre = suya?.lexema.length ?? 0;
        const lee = desde === undefined ? 0 : leeHasta(regla, texto, desde, cubre);
        const devuelve = renglon.slice(cubre, lee);
        const resto = Array.from(renglon.slice(lee)).slice(0, Math.max(0, LETRAS - lee));
        return (
          <li
            key={regla}
            data-gana={lugar === 0 ? '' : undefined}
            data-encaja={suya === undefined ? undefined : ''}
          >
            <small>
              <b>{orden + 1}</b>
              {DE_REGLA[regla]}
            </small>
            <span {...(suya === undefined ? {} : pieza(`candidata-${lugar}`))}>
              {suya !== undefined && <b data-valor>{enCorto(suya.lexema)}</b>}
              {devuelve !== '' && <i>{devuelve}</i>}
              <span aria-hidden>{resto.join('')}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const Vista = ({ estado, paso, pieza }: Props) => (
  <Dibujo paso={paso}>
    <div className="corte">
      <Cede minimo={4}>
        <Programa estado={estado} pieza={pieza} />
      </Cede>
      <Reglas estado={estado} pieza={pieza} />
      <Bandeja estado={estado} paso={paso} pieza={pieza} />
    </div>
  </Dibujo>
);

const MAXIMO = 300;
const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'El texto',
    renglones: 3,
    leer: ({ fuente }) => fuente,
    poner: (_, fuente) => {
      if (fuente.trim() === '') return { error: 'Escribe algo que cortar.' };
      return Array.from(fuente).length > MAXIMO
        ? { error: `Son demasiadas letras. Con ${MAXIMO} hay de sobra.` }
        : { fuente };
    },
  },
];

export default registrarVista(mesaDelLexico, { Vista, ajustes, ajustables: ['fichas-pegadas'] });
