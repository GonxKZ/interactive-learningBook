/** Lo que se toca dentro de un dibujo para cambiarlo. */
import type { ReactNode } from 'react';

/** En papel, o con la pregunta sin contestar, `haz` es `null`: entonces se ve igual y solo se lee. */
export function Mando({
  clase,
  dice,
  haz,
  children,
  marca,
}: {
  readonly clase: string;
  /** Qué pasa al tocarlo, para quien no lo ve. */
  readonly dice: string;
  readonly haz: (() => void) | null;
  readonly children: ReactNode;
  readonly marca?: string | undefined;
}) {
  return haz === null ? (
    <span className={clase} data-marca={marca}>
      {children}
    </span>
  ) : (
    <button type="button" className={clase} aria-label={dice} onClick={haz} data-marca={marca}>
      {children}
    </button>
  );
}

/** Unas cuantas opciones en fila, con la que está puesta señalada. */
export function Elegir<Valor extends string>({
  rotulo,
  opciones,
  puesta,
  dice,
  elige,
}: {
  readonly rotulo: string;
  readonly opciones: readonly { readonly valor: Valor; readonly texto: string }[];
  readonly puesta: Valor;
  readonly dice: (valor: Valor) => string;
  readonly elige: ((valor: Valor) => void) | null;
}) {
  return (
    <div className="elegir">
      <span>{rotulo}</span>
      {opciones.map(({ valor, texto }) => (
        <Mando
          key={valor}
          clase="formas-caja elegir__opcion"
          dice={dice(valor)}
          haz={
            elige === null || valor === puesta
              ? null
              : () => {
                  elige(valor);
                }
          }
          marca={valor === puesta ? 'usada' : undefined}
        >
          {texto}
        </Mando>
      ))}
    </div>
  );
}
