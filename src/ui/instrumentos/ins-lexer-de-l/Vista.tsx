import type { ReactNode } from 'react';
import { mesaDelLexico } from '#dominio/instrumentos/ins-lexer-de-l/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-lexer-de-l/instrumento.ts';
import type { Ficha, ReglaLexica } from '#dominio/lenguaje-l/index.ts';
import { REGLAS_LEXICAS } from '#dominio/lenguaje-l/index.ts';
import { Cede, Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDelLexico>;

const DE_REGLA: Readonly<Record<ReglaLexica, string>> = {
  'palabra-reservada': 'reservada',
  'palabra-blanda': 'blanda',
  nombre: 'nombre',
  real: 'con decimales',
  entero: 'entero',
  texto: 'texto',
  simbolo: 'símbolo',
};

/** El programa con los cortes que ya se han hecho. Lo de detrás del cursor está sin leer. */
function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { texto, cursor, fichas, errores } = estado;
  const hasta = (lugar: number): number => fichas[lugar]?.tramo.fin.indice ?? 0;
  const acabado = fichas.at(-1)?.clase === 'fin';
  const deFicha = ({ lexema, regla, tramo }: Ficha, lugar: number): ReactNode => {
    const suyo = pieza(`ficha-${lugar}`);
    if (regla === null) return null;
    return (
      <span key={lugar}>
        {texto.slice(hasta(lugar - 1), tramo.inicio.indice)}
        <b
          className="corte-ficha"
          data-regla={regla}
          data-actual={lugar === fichas.length - 1 ? '' : undefined}
          {...suyo}
        >
          {lexema}
        </b>
      </span>
    );
  };
  return (
    <pre className="corte-programa">
      {fichas.map(deFicha)}
      <span className="corte-saltado">{texto.slice(hasta(fichas.length - 1), cursor.indice)}</span>
      <i className="corte-cursor" data-actual="" {...pieza('cursor')} />
      <span className="corte-por-leer">{texto.slice(cursor.indice).trimEnd()}</span>
      <b
        className="corte-fin"
        data-esta={acabado ? '' : undefined}
        {...(acabado ? pieza(`ficha-${fichas.length - 1}`) : {})}
      >
        fin
      </b>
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

/** Cuántas letras se enseñan detrás de donde empieza la ficha. */
const LETRAS = 14;

/** Las siete reglas puestas sobre el mismo trozo de texto: lo que cubre cada una, y donde se ha quedado. */
function Reglas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { texto, candidatas, fichas } = estado;
  const desde = candidatas.length === 0 ? undefined : fichas.at(-1)?.tramo.inicio.indice;
  const renglon = desde === undefined ? '' : (texto.slice(desde).split('\n')[0] ?? '');
  return (
    <ol className="corte-reglas">
      {REGLAS_LEXICAS.map((regla) => {
        const lugar = candidatas.findIndex((una) => una.regla === regla);
        const suya = candidatas[lugar];
        const cubre = Array.from(suya?.lexema ?? '');
        const resto = Array.from(renglon).slice(cubre.length, Math.max(LETRAS, cubre.length + 1));
        return (
          <li
            key={regla}
            data-gana={lugar === 0 ? '' : undefined}
            data-encaja={suya === undefined ? undefined : ''}
          >
            <small>{DE_REGLA[regla]}</small>
            <span {...(suya === undefined ? {} : pieza(`candidata-${lugar}`))}>
              {suya !== undefined && <b data-valor>{suya.lexema}</b>}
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
      <Cede minimo={5}>
        <Programa estado={estado} pieza={pieza} />
      </Cede>
      <Reglas estado={estado} pieza={pieza} />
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
