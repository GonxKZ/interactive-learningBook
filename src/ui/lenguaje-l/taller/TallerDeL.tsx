/**
 * El taller de L: un programa que se puede cambiar, las partículas que mueve y lo que ha dado cada trozo suyo en
 * todas las etapas. Son dos páginas enfrentadas del libro; en un teléfono, una detrás de otra.
 */
import { useCallback, useId, useMemo, useReducer, useState, type Dispatch, type ReactElement } from 'react';
import { comparar } from '#dominio/lenguaje-l/taller/comparar.ts';
import {
  esDeCodigo,
  HOJAS,
  type EtapaDeCodigo,
  type NombreDeHoja,
} from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { PROGRAMAS_DEL_TALLER, type ProgramaDelTaller } from '#dominio/lenguaje-l/taller/programas.ts';
import { Caja } from './Caja.tsx';
import { Comentario } from './Comentario.tsx';
import { Etapas } from './Etapas.tsx';
import { Listado } from './Listado.tsx';
import { Trozo } from './Trozo.tsx';
import { empezar, reducir, type AccionDeTaller, type EstadoDeTaller } from './estado.ts';
import { repartirParticulas } from './reparto.ts';
import { simular, type Observacion } from './simulacion.ts';

export interface PropsDeTaller {
  readonly programa: string;
  /** Las etapas que se enseñan. Un capítulo puede pedir solo las suyas. */
  readonly hojas?: readonly NombreDeHoja[] | undefined;
  /** La que aparece abierta. Si no se dice, la primera de las que dejan instrucciones. */
  readonly abierta?: EtapaDeCodigo | undefined;
  /** Si se pueden poner los demás programas. */
  readonly conProgramas?: boolean | undefined;
}

export function programaDelTaller(id: string): ProgramaDelTaller {
  const programa = PROGRAMAS_DEL_TALLER.find((uno) => uno.id === id);
  if (programa === undefined) throw new RangeError(`El taller no tiene ningún programa «${id}»`);
  return programa;
}

export function TallerDeL({
  programa: id,
  hojas = HOJAS,
  abierta = hojas.find(esDeCodigo) ?? 'pila',
  conProgramas = true,
}: PropsDeTaller): ReactElement {
  const [estado, hacer] = useReducer(reducir, id, (suyo) => empezar(programaDelTaller(suyo), abierta));
  const { original, programa, cuantas, siguiendo } = estado;
  // La primera se calcula también al construir: así la página impresa ya lleva sus valores.
  const [observacion, setObservacion] = useState<Observacion>(() =>
    simular(programa.comprobado, repartirParticulas(cuantas)).observar(siguiendo),
  );
  const alObservar = useCallback((nueva: Observacion) => {
    setObservacion(nueva);
  }, []);
  const cambios = useMemo(
    () => new Map(HOJAS.map((cual) => [cual, comparar(original, programa, cual)] as const)),
    [original, programa],
  );
  const idDeErrores = useId();
  return (
    <div className="tl">
      <div className="tl-pagina">
        <div className="tl-media tl-media--programa">
          {conProgramas && <Lenguetas estado={estado} hacer={hacer} />}
          <Listado
            estado={estado}
            observacion={observacion}
            cambiadas={cambios.get('fichas')?.nuevas}
            hacer={hacer}
            idDeErrores={idDeErrores}
          />
          <Comentario id={idDeErrores} estado={estado} observacion={observacion} hacer={hacer} />
        </div>
        <div className="tl-media tl-media--caja">
          <Caja estado={estado} observacion={observacion} hacer={hacer} alObservar={alObservar} />
        </div>
      </div>
      <div className="tl-pagina tl-pagina--hojas">
        <div className="tl-media tl-media--trozo">
          <Trozo estado={estado} observacion={observacion} hojas={hojas} cambios={cambios} hacer={hacer} />
        </div>
        <div className="tl-media tl-media--etapas">
          <Etapas estado={estado} etapas={hojas.filter(esDeCodigo)} cambios={cambios} hacer={hacer} />
        </div>
      </div>
    </div>
  );
}

interface PropsDeParte {
  readonly estado: EstadoDeTaller;
  readonly hacer: Dispatch<AccionDeTaller>;
}

/** Los programas que trae el taller, en lengüetas que asoman por encima del listado. */
function Lenguetas({ estado: { deCasa }, hacer }: PropsDeParte): ReactElement {
  return (
    <ul className="tl-lenguetas" aria-label="Programas">
      {PROGRAMAS_DEL_TALLER.map((programa) => (
        <li key={programa.id}>
          <button
            type="button"
            aria-pressed={deCasa.id === programa.id}
            onClick={() => {
              hacer({ tipo: 'poner-programa', programa });
            }}
          >
            {programa.titulo}
          </button>
        </li>
      ))}
    </ul>
  );
}
