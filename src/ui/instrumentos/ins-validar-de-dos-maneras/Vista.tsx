/**
 * El formulario está en medio. Hacia arriba, las cuatro comprobaciones van en fila, y de cada una sale lo que necesita la
 * siguiente: donde falla una, la línea se desvía a las quejas y a las demás no se llega. Hacia abajo, cada una tiene su propio
 * camino, y al final se junta lo que haya dado.
 */
import type { ReactNode } from 'react';
import {
  loQueLleva,
  mesaDeValidar,
  NOMBRE,
} from '#dominio/instrumentos/ins-validar-de-dos-maneras/instrumento.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-validar-de-dos-maneras/instrumento.ts';
import {
  CAMPOS,
  comoEsta,
  quejaDe,
  quejasDe,
} from '#dominio/instrumentos/ins-validar-de-dos-maneras/validar.ts';
import type { Campo, Como, Manera } from '#dominio/instrumentos/ins-validar-de-dos-maneras/validar.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Marca } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeValidar>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/** El centro de la columna de un campo, de cien. */
const enSuColumna = (lugar: number): number => ((lugar + 0.5) * 100) / CAMPOS.length;

/* — Una comprobación —————————————————————————————————————————————————————————— */

const MARCA: Readonly<Record<Como, Marca | undefined>> = {
  'por-mirar': undefined,
  vale: 'usada',
  mal: 'mal',
  'no-se-llama': 'vacia',
};

function Comprobacion({
  estado: { formulario, vistos },
  manera,
  campo,
  pieza,
}: { readonly manera: Manera; readonly campo: Campo } & Con<'estado' | 'pieza'>) {
  const como = comoEsta(manera, formulario, campo, vistos);
  return (
    <span
      className="formas-caja validar-comprobacion"
      data-como={como}
      data-marca={MARCA[como]}
      data-actual={CAMPOS.indexOf(campo) === vistos - 1 ? '' : undefined}
      {...pieza(`${manera}/${campo}`)}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {como === 'vale' && <path d="M2 8.5l4 4 8-9" />}
        {como === 'mal' && <path d="M3 3l10 10M13 3L3 13" />}
      </svg>
    </span>
  );
}

/* — Las dos maneras ———————————————————————————————————————————————————————————— */

/** Su nombre a un lado y al otro lo que lleva dado. */
const Letrero = ({ estado, manera }: { readonly manera: Manera } & Con<'estado'>) => (
  <p className="validar-letrero">
    <span>
      <b>{manera}</b> <code>{manera === 'atadas' ? 'and_then' : 'junta'}</code>
    </span>
    <b data-valor>{loQueLleva(manera, estado)}</b>
  </p>
);

/** Las quejas, con el sitio de todas las que puede haber. */
function Quejas({ estado: { formulario, vistos }, manera }: { readonly manera: Manera } & Con<'estado'>) {
  const quejas = quejasDe(manera, formulario, vistos);
  return (
    <div className="validar-quejas" data-manera={manera}>
      {quejas.length > 0 && (
        <ul className="validar-lista">
          {quejas.map((campo) => (
            <li key={campo}>{quejaDe(campo, formulario[campo])}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** La vía de las que valen, a media altura de las cajas, y encima la de las quejas. */
const [VIA, DESVIO] = [23, 4];

function EnCadena({ estado, pieza, relacion }: Con<'estado' | 'pieza' | 'relacion'>) {
  const { formulario, vistos, acabado } = estado;
  const falla = CAMPOS.findIndex((campo) => comoEsta('atadas', formulario, campo, vistos) === 'mal');
  /** Cuántas han salido bien seguidas. */
  const bien = falla === -1 ? vistos : falla;
  return (
    <div className="validar-manera" {...pieza('atadas')}>
      <Letrero estado={estado} manera="atadas" />
      <Quejas estado={estado} manera="atadas" />
      <div className="validar-cadena">
        <svg className="validar-vias" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
          {CAMPOS.map((campo, i) => {
            const anterior = CAMPOS[i - 1];
            return (
              <path
                key={campo}
                d={`M${i === 0 ? 0 : enSuColumna(i - 1)} ${VIA}H${enSuColumna(i)}`}
                data-hecha={i < vistos && i <= bien ? '' : undefined}
                {...(anterior === undefined ? {} : relacion(`atadas/${campo}`, `atadas/${anterior}`))}
              />
            );
          })}
          <path
            d={`M${enSuColumna(CAMPOS.length - 1)} ${VIA}H100`}
            data-hecha={acabado && bien === CAMPOS.length ? '' : undefined}
          />
          {falla !== -1 && <path d={`M${enSuColumna(falla)} ${VIA}V${DESVIO}H100`} data-queja="" />}
        </svg>
        <div className="validar-fila">
          {CAMPOS.map((campo) => (
            <Comprobacion key={campo} estado={estado} manera="atadas" campo={campo} pieza={pieza} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PorSeparado({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { formulario, vistos, acabado } = estado;
  const hayQuejas = quejasDe('juntas', formulario, vistos).length > 0;
  return (
    <div className="validar-manera" {...pieza('juntas')}>
      <div className="validar-fila">
        {CAMPOS.map((campo) => (
          <Comprobacion key={campo} estado={estado} manera="juntas" campo={campo} pieza={pieza} />
        ))}
      </div>
      <svg className="validar-embudo" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true">
        <path
          d={`M${enSuColumna(0)} 10H100`}
          data-hecha={acabado && !hayQuejas ? '' : undefined}
          data-queja={acabado && hayQuejas ? '' : undefined}
        />
        {CAMPOS.map((campo, i) => {
          const como = comoEsta('juntas', formulario, campo, vistos);
          return (
            <path
              key={campo}
              d={`M${enSuColumna(i)} 0V10`}
              data-hecha={como === 'vale' ? '' : undefined}
              data-queja={como === 'mal' ? '' : undefined}
            />
          );
        })}
      </svg>
      <Letrero estado={estado} manera="juntas" />
      <Quejas estado={estado} manera="juntas" />
    </div>
  );
}

/* — El formulario —————————————————————————————————————————————————————————————— */

/** De cada campo salen dos líneas, y la de arriba no se usa si a esa comprobación no se llega. */
function Lineas({ estado: { formulario, vistos }, manera }: { readonly manera: Manera } & Con<'estado'>) {
  return (
    <div className="validar-fila validar-lineas" aria-hidden="true">
      {CAMPOS.map((campo) => {
        const como = comoEsta(manera, formulario, campo, vistos);
        return <i key={campo} data-hecha={como === 'vale' || como === 'mal' ? '' : undefined} />;
      })}
    </div>
  );
}

function ElFormulario({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="validar-fila validar-formulario" {...pieza('formulario')}>
      {CAMPOS.map((campo) => {
        const escrito = estado.formulario[campo];
        const pone: ReactNode = escrito === '' ? <small>vacío</small> : <b>{escrito}</b>;
        return (
          <div key={campo}>
            <span className="validar-campo" {...pieza(`campo/${campo}`)}>
              {NOMBRE[campo]}
            </span>
            {medio === 'papel' ? (
              <span className="validar-casilla">{pone}</span>
            ) : (
              <button
                type="button"
                className="validar-casilla"
                disabled={actuar === null}
                aria-label={`${NOMBRE[campo]}: ${escrito === '' ? 'vacío' : escrito}. ${mesaDeValidar.motor
                  .describir({ tipo: 'escribe', campo }, estado)
                  .replaceAll('`', '')}`}
                onClick={() => actuar?.({ tipo: 'escribe', campo })}
              >
                {pone}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <div className="validar-dibujo">
      <EnCadena estado={estado} pieza={pieza} relacion={relacion} />
      <Lineas estado={estado} manera="atadas" />
      <ElFormulario estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
      <Lineas estado={estado} manera="juntas" />
      <PorSeparado estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/** Lo que pone en el campo va a las comprobaciones que lo miran. */
const viajes = ({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'mira') return [];
    const { campo, formulario } = suceso;
    const que = formulario[campo] === '' ? 'vacío' : formulario[campo];
    return (['atadas', 'juntas'] as const)
      .filter((manera) => comoEsta(manera, formulario, campo, estado.vistos) !== 'no-se-llama')
      .map((manera) => ({ desde: `campo/${campo}`, hacia: `${manera}/${campo}`, que }));
  });

export default registrarVista(mesaDeValidar, { Vista, viajes });
