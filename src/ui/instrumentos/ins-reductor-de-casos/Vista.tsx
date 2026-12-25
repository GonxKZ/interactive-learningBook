/**
 * El programa mengua a la vista: las líneas que se quitan se tachan y después se quedan en su raya. La raya avanza una
 * prueba en cada paso. Lleva una muesca donde se probó sin la línea y volvió, y un aspa donde se fue del todo.
 */
import { useState } from 'react';
import { mesaDelReductor } from '#dominio/instrumentos/ins-reductor-de-casos/instrumento.ts';
import { FALLA, motor, pasosDe, tocan } from '#dominio/instrumentos/ins-reductor-de-casos/motor.ts';
import type { Paso, Prueba } from '#dominio/instrumentos/ins-reductor-de-casos/motor.ts';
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

function Raya({
  numero,
  pasos,
  largo,
}: Record<'numero' | 'largo', number> & { readonly pasos: readonly Paso[] }) {
  const { vuelve, seVa } = vidaDe(numero, pasos);
  const acaba = seVa === null ? pasos.length : seVa + 0.5;
  const suya: Medidas = { '--acaba': acaba / largo };
  return (
    <span className="reductor__raya" style={suya} aria-hidden="true">
      <svg viewBox={`0 0 ${largo} 1`} preserveAspectRatio="none">
        <path d={`M0 .5H${acaba}`} />
        <path d={vuelve.map((prueba) => `M${prueba + 0.5} 0V1`).join('')} />
      </svg>
      {seVa !== null && <s />}
    </span>
  );
}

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
  const hechos = pasosDe(estado);
  const probadas = pruebas.at(-1)?.sin ?? [];
  const siguientes = acabado ? [] : tocan(estado);
  const [primera] = probadas.length > 0 ? probadas : siguientes;
  const largo = Math.max(pasos, hechos.length, 1);
  const cuantas: Medidas = { '--lineas': programa.length };
  return (
    <div className="reductor__programa" style={cuantas} {...pieza('programa')}>
      <p>
        <span>
          Quedan <b data-valor>{quedan.length}</b>
        </span>
        <span>
          falla por <ConCodigo>{porQue(fallo)}</ConCodigo>
        </span>
        <span className="reductor__eje" aria-hidden="true">
          <small>prueba 1</small>
          <small>{largo}</small>
        </span>
      </p>
      <Cede minimo={6}>
        {programa.map((linea, lugar) => {
          const numero = lugar + 1;
          const suya: Medidas = { '--sangria': sangriaDe(linea) };
          const raya = <Raya numero={numero} pasos={hechos} largo={largo} />;
          const probada = probadas.includes(numero);
          const actual = numero === primera ? '' : undefined;
          if (!quedan.includes(numero))
            return (
              <div key={numero} className="reductor__quitada" style={suya} data-actual={actual}>
                {probada && <i>{numero}</i>}
                {probada && <code>{linea.trim()}</code>}
                {raya}
              </div>
            );
          return (
            <div
              key={numero}
              className="reductor__linea"
              style={suya}
              data-probada={probada ? '' : undefined}
              data-toca={siguientes.includes(numero) ? '' : undefined}
              data-marcada={marcadas.includes(numero) ? '' : undefined}
              data-se-elige={marcar === null ? undefined : ''}
              data-actual={actual}
              {...pieza(`programa/${numero}`)}
              onClick={(evento) => {
                if (marcar === null) return;
                evento.preventDefault();
                marcar(numero);
              }}
            >
              <i>{numero}</i>
              <code>{linea.trim()}</code>
              {numero === fallaEn && <em>falla</em>}
              {raya}
            </div>
          );
        })}
      </Cede>
    </div>
  );
}

const decision = ({ sirve, sin }: Prueba): string => {
  const vuelve = sin.length === 1 ? 'vuelve' : 'vuelven';
  return sirve ? `No ${vuelve}.` : `${vuelve.replace('v', 'V')}.`;
};

function LoQueSeDecide({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { pruebas, acabado } = estado;
  const ultima = pruebas.at(-1);
  const valor = (id: string): string => motor.examinar(estado, id)?.valor ?? '';
  return (
    <div className="reductor__decide">
      <p className="reductor__prueba" {...pieza('prueba')}>
        {ultima === undefined ? (
          'Todavía no se ha quitado nada.'
        ) : (
          <>
            <span {...pieza('prueba/sin')}>
              Sin <b data-valor>{`${valor('prueba/sin')},`}</b>
            </span>{' '}
            <span {...pieza('prueba/veredicto')}>
              <b data-valor>
                <ConCodigo>{`${valor('prueba/veredicto')}.`}</ConCodigo>
              </b>
            </span>{' '}
            <strong data-valor>{decision(ultima)}</strong>
          </>
        )}
      </p>
      <i {...relacion('criterio', 'prueba')} />
      <p className="reductor__criterio" {...pieza('criterio')}>
        Vale {valor('criterio')}
      </p>
      <p className="reductor__cuenta" {...pieza('cuenta')}>
        <span>
          <b data-valor>{pruebas.length}</b> {pruebas.length === 1 ? 'prueba' : 'pruebas'}
        </span>
        <span {...pieza('cuenta/largo')}>
          <b data-valor>{acabado ? 'No sobra ninguna sola' : `Luego, sin ${valor('cuenta/largo')}`}</b>
        </span>
      </p>
    </div>
  );
}

function Vista({ estado, escena, medio, paso, pasos, pieza, relacion, actuar }: Props) {
  const [marcadas, ponerMarcadas] = useState<readonly number[]>([]);
  const suyas = estado.quedan.filter((numero) => marcadas.includes(numero));
  const accion = { tipo: 'quita', lineas: suyas } as const;
  const seEligen = escena === SE_ELIGEN && medio === 'pantalla';
  const marcar = (numero: number): void => {
    ponerMarcadas(suyas.includes(numero) ? suyas.filter((otro) => otro !== numero) : [...suyas, numero]);
  };
  return (
    <Dibujo paso={paso}>
      <Programa
        estado={estado}
        pasos={pasos}
        pieza={pieza}
        marcadas={suyas}
        marcar={seEligen && actuar !== null ? marcar : null}
      />
      <LoQueSeDecide estado={estado} pieza={pieza} relacion={relacion} />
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
