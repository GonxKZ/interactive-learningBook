/**
 * El programa entero, siempre a la vista. Lo que se ha ido está tachado. Cada línea lleva un trazo con una casilla por
 * prueba: llena si estaba en lo que se ejecutó, floja si se probó sin ella y volvió, y nada desde que se fue.
 */
import { useState } from 'react';
import { mesaDelReductor } from '#dominio/instrumentos/ins-reductor-de-casos/instrumento.ts';
import { FALLA, motor, pasosDe, tocan } from '#dominio/instrumentos/ins-reductor-de-casos/motor.ts';
import type { Prueba as PruebaHecha } from '#dominio/instrumentos/ins-reductor-de-casos/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { ConCodigo } from '../comun/ConCodigo.tsx';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { vidaDe } from './vida.ts';

type Props = PropsDeVista<typeof mesaDelReductor>;

/** La escena en la que las líneas se quitan tocándolas. En las que comparan dos reductores, solo se mira. */
const SE_ELIGEN = 'a-mano';

const sangriaDe = (linea: string): number => (linea.length - linea.trimStart().length) / 4;

/** «falla por desbordamiento»: sin artículo cabe en media página. */
const porQue = (fallo: Props['estado']['fallo']): string => FALLA[fallo].replace(/^(?:una?|el) /u, '');

function Programa({
  estado,
  pasos,
  pieza,
  marcadas,
  marcar,
}: Pick<Props, 'estado' | 'pasos' | 'pieza'> & {
  readonly marcadas: readonly number[];
  readonly marcar: ((numero: number) => void) | null;
}) {
  const { programa, quedan, pruebas, acabado, fallo, fallaEn } = estado;
  const hechas = pasosDe(estado);
  const ultima = pruebas.at(-1);
  const [primera] = ultima?.sin ?? tocan(estado);
  const siguientes = acabado ? [] : tocan(estado);
  const columnas = Math.max(pasos, hechas.length, 1);
  return (
    <div className="reductor__programa" {...pieza('programa')}>
      <p>
        <span>
          <b data-valor>{quedan.length}</b> de {programa.length} líneas
        </span>
        <span>
          falla por <ConCodigo>{porQue(fallo)}</ConCodigo>
        </span>
      </p>
      <Cede minimo={6}>
        {programa.map((linea, lugar) => {
          const numero = lugar + 1;
          const queda = quedan.includes(numero);
          const { esta, vuelve } = vidaDe(numero, hechas);
          const suya: Medidas = { '--sangria': sangriaDe(linea) };
          const seElige = marcar !== null && queda;
          return (
            <div
              key={numero}
              className="reductor__linea"
              style={suya}
              data-quitada={queda ? undefined : ''}
              data-probada={ultima?.sin.includes(numero) === true ? '' : undefined}
              data-toca={siguientes.includes(numero) ? '' : undefined}
              data-marcada={marcadas.includes(numero) && queda ? '' : undefined}
              data-se-elige={seElige ? '' : undefined}
              data-actual={numero === primera ? '' : undefined}
              {...pieza(`programa/${numero}`)}
              onClick={(evento) => {
                if (!seElige) return;
                evento.preventDefault();
                marcar(numero);
              }}
            >
              <i>{numero}</i>
              <code>{linea.trim()}</code>
              {numero === fallaEn && <em>falla</em>}
              <svg viewBox={`0 0 ${columnas} 1`} preserveAspectRatio="none" aria-hidden="true">
                <path data-vuelve="" d={vuelve} />
                <path d={esta} />
              </svg>
            </div>
          );
        })}
      </Cede>
    </div>
  );
}

const decision = ({ sirve, sin }: PruebaHecha): string => {
  const vuelve = sin.length === 1 ? 'vuelve' : 'vuelven';
  return sirve ? `No ${vuelve}.` : `Se ${vuelve} a poner.`;
};

function Prueba({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const ultima = estado.pruebas.at(-1);
  const valor = (id: string): string => motor.examinar(estado, id)?.valor ?? '';
  return (
    <div className="reductor__decide">
      <p className="reductor__prueba" data-sirve={ultima?.sirve} {...pieza('prueba')}>
        {ultima === undefined ? (
          'Todavía no se ha probado sin ninguna.'
        ) : (
          <>
            <span {...pieza('prueba/sin')}>
              Sin <b data-valor>{valor('prueba/sin')}</b>,
            </span>{' '}
            <span {...pieza('prueba/veredicto')}>
              <b data-valor>
                <ConCodigo>{valor('prueba/veredicto')}</ConCodigo>
              </b>
              .
            </span>{' '}
            <strong data-valor>{decision(ultima)}</strong>
          </>
        )}
      </p>
      <i {...relacion('criterio', 'prueba')} />
      <p className="reductor__criterio" {...pieza('criterio')}>
        Vale {valor('criterio')}
      </p>
    </div>
  );
}

function Vista({ estado, escena, medio, paso, pasos, pieza, relacion, actuar }: Props) {
  const [marcadas, ponerMarcadas] = useState<readonly number[]>([]);
  const { quedan, pruebas } = estado;
  const suyas = marcadas.filter((numero) => quedan.includes(numero)).toSorted((una, otra) => una - otra);
  const accion = { tipo: 'quita', lineas: suyas } as const;
  const seEligen = escena === SE_ELIGEN && medio === 'pantalla';
  return (
    <Dibujo paso={paso}>
      <div className="reductor" data-en-papel={medio === 'papel' ? '' : undefined}>
        <Programa
          estado={estado}
          pasos={pasos}
          pieza={pieza}
          marcadas={seEligen ? suyas : []}
          marcar={
            !seEligen || actuar === null
              ? null
              : (numero) => {
                  ponerMarcadas(
                    suyas.includes(numero) ? suyas.filter((otro) => otro !== numero) : [...suyas, numero],
                  );
                }
          }
        />
        <p className="reductor__cuenta" {...pieza('cuenta')}>
          <span>
            <b data-valor>{pruebas.length}</b> {pruebas.length === 1 ? 'prueba' : 'pruebas'}
          </span>
          <span {...pieza('cuenta/largo')}>
            <b data-valor>
              {estado.acabado
                ? 'No sobra ninguna sola'
                : `La siguiente, sin ${motor.examinar(estado, 'cuenta/largo')?.valor ?? ''}`}
            </b>
          </span>
        </p>
      </div>
      <Prueba estado={estado} pieza={pieza} relacion={relacion} />
      {seEligen && (
        <p className="reductor__manda">
          {actuar !== null && suyas.length > 0 ? (
            <button
              type="button"
              className="toque"
              onClick={() => {
                actuar(accion);
                ponerMarcadas([]);
              }}
            >
              {motor.describir(accion, estado)}
            </button>
          ) : (
            'Toca las líneas que quieras quitar'
          )}
        </p>
      )}
    </Dibujo>
  );
}

export default registrarVista(mesaDelReductor, { Vista });
