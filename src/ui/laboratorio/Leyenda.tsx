/**
 * Lo que se lee al pie de la lámina. Cada parte guarda desde el principio el sitio de lo más largo que tendrá que
 * decir en la historia del libro: al pasar de un paso a otro cambian las palabras y no se mueve nada de la página. En
 * la del lector tampoco, y si algo no cabe, sigue a la vuelta.
 */
import type { ReactNode } from 'react';
import { Aspa, Casilla } from '../libro/papel/Casilla.tsx';
import { Marcado } from '../texto/Marcado.tsx';
import { Hueco } from './Hueco.tsx';
import { Molde } from './Molde.tsx';
import type { Relato } from './relato.ts';
import { avisoDeFuturo, CIERRES, LO_ELIGES_TU } from './textos.ts';

/** Varias cosas en el mismo sitio, del alto de la mayor. Solo se ve la que no es un molde. */
export function Apilado({ moldes, children }: { readonly moldes: ReactNode; readonly children: ReactNode }) {
  return (
    <div className="apilado">
      <div className="apilado__moldes" aria-hidden="true">
        {moldes}
      </div>
      {children}
    </div>
  );
}

function MoldeDeOpcion({ texto }: { readonly texto: string }) {
  return (
    <div>
      <span className="casilla">
        <Aspa />
        <span>
          <Molde texto={texto} />
        </span>
      </span>
    </div>
  );
}

function MoldeDeRelato({
  rotulo,
  relato: { texto, cierre, posibles },
}: {
  readonly rotulo: string | null;
  readonly relato: Relato;
}) {
  return (
    <div className="banco__molde">
      <p>
        {rotulo !== null && (
          <strong>
            <Molde texto={`${rotulo}. `} />
          </strong>
        )}
        <Molde texto={texto} />
      </p>
      {cierre !== null && <p className="banco__molde-aparte" data-molde={CIERRES[cierre]} />}
      {posibles.length > 0 && (
        <>
          <p className="banco__molde-aparte" data-molde={LO_ELIGES_TU} />
          <div className="banco__acciones">
            {posibles.map((una) => (
              <MoldeDeOpcion key={una} texto={una} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export interface RelatoDeAhora extends Relato {
  readonly rotulo: string | null;
  /** Este paso lo ha dado la otra historia. */
  readonly enEspera: boolean;
  /** Los que tendrá que contar en algún paso. */
  readonly todos: readonly Relato[];
  /** Las que habrá que elegir en algún paso. */
  readonly opciones: readonly string[];
}

export function Relatos({
  relatos,
  cerrada,
  alElegir,
}: {
  readonly relatos: readonly RelatoDeAhora[];
  /** Falta contestar la pregunta: aún no ha ocurrido nada y no hay nada que elegir. */
  readonly cerrada: boolean;
  readonly alElegir: (pista: number, cual: number) => void;
}) {
  return (
    <div className="banco__relatos">
      {relatos.map(({ rotulo, texto, enEspera, todos, opciones, ...suyo }, pista) => {
        const { cierre, posibles } = cerrada ? { cierre: null, posibles: [] } : suyo;
        return (
          <Hueco
            key={pista}
            leido={[texto, cierre, ...posibles].join(' ')}
            moldes={todos.map((relato, lugar) => (
              <MoldeDeRelato key={lugar} rotulo={rotulo} relato={relato} />
            ))}
            enteros={opciones.map((una) => (
              <MoldeDeOpcion key={una} texto={una} />
            ))}
          >
            <div className="banco__relato" data-en-espera={enEspera ? '' : undefined}>
              <p>
                {rotulo !== null && (
                  <span className="banco__rotulo">
                    <Marcado texto={rotulo} />.{' '}
                  </span>
                )}
                <Marcado texto={texto} />
              </p>
              {cierre !== null && <p className="banco__cierre">{CIERRES[cierre]}</p>}
              {posibles.length > 0 && (
                <>
                  <p className="banco__cierre">{LO_ELIGES_TU}</p>
                  <ul className="banco__acciones">
                    {posibles.map((una, cual) => (
                      <li key={una}>
                        <Casilla
                          marcada={false}
                          alMarcar={() => {
                            alElegir(pista, cual);
                          }}
                        >
                          <Marcado texto={una} />
                        </Casilla>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </Hueco>
        );
      })}
    </div>
  );
}

/** Lo que le ha pasado a la historia por lo que ha hecho el lector, y cómo volver atrás. */
export function Recado({
  texto,
  alDeshacer,
  alReiniciar,
}: {
  readonly texto: string | null;
  readonly alDeshacer: (() => void) | null;
  readonly alReiniciar: (() => void) | null;
}) {
  return (
    <Hueco
      leido={texto ?? ''}
      moldes={
        <p className="banco__molde-aparte">
          <span data-molde={`${avisoDeFuturo(10)} Borra lo último o vuelve a la del libro.`} />
        </p>
      }
    >
      {texto !== null && (
        <p className="banco__cierre">
          <Marcado texto={texto} />{' '}
          {alDeshacer !== null && (
            <>
              <button type="button" className="toque" onClick={alDeshacer}>
                Borra lo último
              </button>{' '}
              o{' '}
            </>
          )}
          {alReiniciar !== null && (
            <button type="button" className="toque" onClick={alReiniciar}>
              {alDeshacer === null ? 'Vuelve a la del libro' : 'vuelve a la del libro'}
            </button>
          )}
        </p>
      )}
    </Hueco>
  );
}

export interface InvarianteDeAhora {
  readonly nombre: string;
  /** En qué historias se ha roto en este paso, por su rótulo. */
  readonly rotoEn: readonly string[];
}

const dondeSeRompe = (rotulos: readonly string[]): string =>
  rotulos.some((rotulo) => rotulo !== '') ? ` (${rotulos.join(' y ')})` : '';

export function Invariantes({
  invariantes,
  rotulos,
}: {
  readonly invariantes: readonly InvarianteDeAhora[];
  /** Los de todas las historias. En la del lector se puede romper en cualquiera, y hay que guardar sitio para decirlo. */
  readonly rotulos: readonly string[];
}) {
  return (
    <ul className="banco__invariantes" aria-label="Lo que la teoría dice que siempre se cumple">
      {invariantes.map(({ nombre, rotoEn }) => (
        <li key={nombre}>
          <Apilado
            moldes={
              <p data-roto="">
                <span data-molde="Se ha roto: " />
                <Molde texto={nombre} />
                <Molde texto={dondeSeRompe(rotulos)} />
              </p>
            }
          >
            <p data-roto={rotoEn.length > 0 ? '' : undefined}>
              <span className="banco__sello">{rotoEn.length > 0 ? 'Se ha roto' : 'Se cumple'}</span>{' '}
              <span>
                <Marcado texto={nombre} />
                <Marcado texto={dondeSeRompe(rotoEn)} />
              </span>
            </p>
          </Apilado>
        </li>
      ))}
    </ul>
  );
}
