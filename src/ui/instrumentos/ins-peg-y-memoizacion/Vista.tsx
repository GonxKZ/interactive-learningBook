/**
 * Un casillero, con una fila por regla y una columna por letra. Con apuntes, en cada casilla se guarda un papel con lo que
 * dio la regla, y ya no se vuelve a hacer. Sin ellos, los papeles se tiran y la casilla cuenta las veces que se ha hecho lo
 * mismo.
 */
import { mesaDelPeg } from '#dominio/instrumentos/ins-peg-y-memoizacion/instrumento.ts';
import { leer, REGLAS } from '#dominio/instrumentos/ins-peg-y-memoizacion/lectura.ts';
import { idDe, lecturaDe, ver } from '#dominio/instrumentos/ins-peg-y-memoizacion/motor.ts';
import type {
  Accion,
  Casilla,
  Configuracion,
  EnLaMesa,
} from '#dominio/instrumentos/ins-peg-y-memoizacion/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { literal } from '#dominio/texto/marcado.ts';

type Props = PropsDeVista<typeof mesaDelPeg>;

/** Lo que pone en el papel de una casilla. */
const seQueda = (fin: number | null): string => (fin === null ? 'no' : `→ ${fin}`);

function UnaCasilla({
  casilla,
  mesa: { ultima },
  conApuntes,
  mayor,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly casilla: Casilla;
  readonly mesa: EnLaMesa;
  readonly conApuntes: boolean;
  /** Las veces de la que más se hace, para que las barras tengan la misma escala. */
  readonly mayor: number;
}) {
  const { regla, letra, hecha, mirada, fin, espera } = casilla;
  const esLaUltima = ultima?.regla === regla && ultima.letra === letra;
  const medidas: Medidas = { '--parte': hecha / mayor };
  return (
    <span
      className="peg__casilla"
      data-espera={espera ? '' : undefined}
      data-ultima={esLaUltima ? (ultima.apuntada ? 'apunte' : 'acaba') : undefined}
      data-se-tira={esLaUltima && ultima.seTira !== null ? '' : undefined}
      style={medidas}
      {...pieza(idDe(casilla))}
    >
      {conApuntes ? (
        <>
          {fin === undefined ? <i className="peg__hueco" /> : <b className="peg__papel">{seQueda(fin)}</b>}
          <small data-valor>
            {fin === undefined ? 'espera' : mirada === 0 ? 'hecha' : `mirada ${mirada}`}
          </small>
        </>
      ) : (
        <>
          <b data-valor>{hecha}</b>
          <small>{fin === undefined ? '…' : seQueda(fin)}</small>
          <i className="peg__barra" aria-hidden="true" />
        </>
      )}
    </span>
  );
}

function Vista({ estado, pieza, medio }: Props) {
  const mesa = ver(estado);
  const { texto, conApuntes } = estado;
  const letras = Array.from(texto);
  const enCadaCasilla = new Map<string, number>();
  for (const { empiezan } of lecturaDe(estado).vueltas)
    for (const llamada of empiezan)
      enCadaCasilla.set(idDe(llamada), (enCadaCasilla.get(idDe(llamada)) ?? 0) + 1);
  const mayor = Math.max(1, ...enCadaCasilla.values());
  const { ultima } = mesa;
  const medidas: Medidas = { '--columnas': letras.length };
  return (
    <div className="peg banco__desliza" data-en-papel={medio === 'papel' ? '' : undefined}>
      <div className="peg__casillero" style={medidas}>
        <p className="peg__texto" {...pieza('texto')}>
          <span>Letra</span>
          {letras.map((letra, i) => (
            <span
              key={i}
              data-leida={
                ultima !== null && i >= ultima.letra && i < (ultima.fin ?? ultima.letra) ? '' : undefined
              }
            >
              <code>{letra}</code>
              <small>{i}</small>
            </span>
          ))}
        </p>
        {REGLAS.flatMap((regla, fila) => [
          <code key={regla} className="peg__regla" style={{ gridRow: fila + 2 }}>
            {regla}
          </code>,
          ...letras.map((_, letra) => {
            const casilla = mesa.casillas.find((una) => una.regla === regla && una.letra === letra);
            const sitio = { gridRow: fila + 2, gridColumn: letra + 2 };
            return (
              <span key={`${regla} ${letra}`} className="peg__sitio" style={sitio}>
                {casilla !== undefined && (
                  <UnaCasilla
                    casilla={casilla}
                    mesa={mesa}
                    conApuntes={conApuntes}
                    mayor={mayor}
                    pieza={pieza}
                  />
                )}
              </span>
            );
          }),
        ])}
      </div>
      <p className="peg__cuenta" {...pieza('llamadas')}>
        <span>
          Reglas empezadas <b data-valor>{numeroEscrito(mesa.llamadas)}</b>
        </span>
        {conApuntes && (
          <span>
            Apuntes mirados <b>{mesa.miradas}</b>
          </span>
        )}
      </p>
    </div>
  );
}

/** Con más, la historia sin apuntes no acabaría nunca de contarse. */
const LO_MAS = { llamadas: 400, letras: 9 } as const;

function revisar(texto: string): string | null {
  if (texto === '') return 'Escribe algo que leer, como `(1)`.';
  const rara = /and|or|[\d+<()]/gu[Symbol.replace](texto, '');
  if (rara !== '')
    return `La gramática no tiene «${literal(Array.from(rara)[0] ?? '')}». Solo números, \`+\`, \`<\`, \`and\`, \`or\` y paréntesis.`;
  if (texto.length > LO_MAS.letras) return `De ${LO_MAS.letras} letras como mucho.`;
  const { fin } = leer(texto, true);
  if (fin === null) return 'Así no se puede empezar a leer. Mira si falta un número o un paréntesis.';
  if (fin < texto.length) return `Se lee hasta la letra ${fin}, y lo que hay detrás no encaja.`;
  return leer(texto, false, LO_MAS.llamadas + 1).llamadas > LO_MAS.llamadas
    ? `Sin apuntes haría más de ${LO_MAS.llamadas} llamadas. Quita algún paréntesis.`
    : null;
}

const AJUSTES: readonly Ajuste<Configuracion>[] = [
  {
    id: 'texto',
    clase: 'texto',
    rotulo: 'Lo que se lee',
    ayuda: 'Por ejemplo, `1+2<3` o `(1)and(2)`.',
    renglones: 1,
    leer: ({ texto }) => texto,
    poner: (con, valor) => {
      const texto = valor.replaceAll(/\s/gu, '');
      const error = revisar(texto);
      return error === null ? { ...con, texto } : { error };
    },
  },
];

export default registrarVista(mesaDelPeg, {
  Vista,
  ajustes: AJUSTES,
  ajustables: ['parentesis-dentro-de-parentesis'],
  acciones: (estado): readonly Accion[] => (ver(estado).esperan.length > 0 ? ['acabar'] : []),
});
