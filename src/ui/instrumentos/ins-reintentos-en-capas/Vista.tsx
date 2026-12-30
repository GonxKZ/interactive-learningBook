/**
 * Un edificio con un piso por servicio y la base de datos en el sótano. El tiempo va hacia la derecha. En cada piso hay un trozo
 * por cada vez que lo llaman, el primero de cada tanda más claro que los reintentos, así que encima de tres trozos del 5 hay uno
 * del 4. Lo que aún no ha ocurrido no se ve, y las cuentas son las de ahora: cuántas serán se averigua dejándolo correr.
 *
 * El número de cada piso es lo que insiste, y se toca para cambiarlo.
 */
import {
  COMO_MUCHO,
  enLaBase,
  llamadas,
  losQueInsisten,
} from '#dominio/instrumentos/ins-reintentos-en-capas/capas.ts';
import {
  enPreguntas,
  mesaDeReintentos,
  vanEnLaBase,
} from '#dominio/instrumentos/ins-reintentos-en-capas/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-reintentos-en-capas/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeReintentos>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/** Con más, los trozos miden menos de dos píxeles y se pinta la tira entera. */
const SE_DISTINGUEN = 100;

/** Las llamadas a un piso, una al lado de otra. `tanda` es lo que insiste el de encima. */
function Llamadas({
  estado,
  cuantas,
  tanda,
  todasIguales = false,
}: {
  readonly cuantas: number;
  readonly tanda: number;
  readonly todasIguales?: boolean;
} & Con<'estado'>) {
  const medidas: Medidas = {
    '--cada': `${100 / cuantas}%`,
    '--tanda': `${(100 * tanda) / cuantas}%`,
    '--hecho': `${(100 * vanEnLaBase(estado)) / enLaBase(estado)}%`,
  };
  return (
    <span
      className="pisos-llamadas"
      style={medidas}
      data-juntas={cuantas > SE_DISTINGUEN ? '' : undefined}
      data-sin-tanda={tanda === 1 ? '' : undefined}
      data-iguales={todasIguales ? '' : undefined}
      aria-hidden="true"
    >
      <i />
    </span>
  );
}

const enLlamadas = (cuantas: number): string =>
  cuantas === 0 ? 'ninguna llamada' : cuantas === 1 ? '1 llamada' : `${cuantas} llamadas`;
/** Las que le han hecho hasta ahora, contando la que esté a medias. */
const lasQueVan = (estado: Estado, cuantas: number): number =>
  Math.ceil((vanEnLaBase(estado) * cuantas) / enLaBase(estado));

function UnPiso({
  estado,
  piso,
  pieza,
  actuar,
  medio,
}: { readonly piso: number } & Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const suyos = estado.intentos[piso] ?? 1;
  const cuantas = llamadas(estado)[piso] ?? 1;
  const cuenta = losQueInsisten(estado)[piso] === suyos;
  const intentos = (
    <>
      <b>{suyos}</b> <small>{suyos === 1 ? 'vez' : 'veces'}</small>
    </>
  );
  return (
    <div className="pisos-piso" data-callado={cuenta ? undefined : ''}>
      {medio === 'papel' ? (
        <span className="pisos-intentos">{intentos}</span>
      ) : (
        <button
          type="button"
          className="pisos-intentos"
          disabled={actuar === null}
          aria-label={`${suyos} ${suyos === 1 ? 'vez' : 'veces'} prueba el servicio ${piso + 1}. Que pruebe ${(suyos % COMO_MUCHO) + 1}`}
          onClick={() => actuar?.({ tipo: 'intentos', piso })}
        >
          {intentos}
        </button>
      )}
      <span className="pisos-dentro" {...pieza(`servicio/${piso + 1}`)}>
        <span>
          servicio {piso + 1} <small data-valor>{enLlamadas(lasQueVan(estado, cuantas))}</small>
        </span>
        <Llamadas estado={estado} cuantas={cuantas} tanda={losQueInsisten(estado)[piso - 1] ?? 1} />
      </span>
    </div>
  );
}

function LaBase({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const van = vanEnLaBase(estado);
  const todas = enLaBase(estado);
  return (
    <div className="pisos-base" data-actual="" {...pieza('base')}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M4 8v16c0 7 24 7 24 0V8" />
        <ellipse cx="16" cy="8" rx="12" ry="5" />
        <path d="M4 16c0 7 24 7 24 0" />
      </svg>
      <span className="pisos-dentro">
        <span>
          base de datos <b data-valor>{van === todas ? enPreguntas(van) : `van ${van}`}</b>
        </span>
        <Llamadas estado={estado} cuantas={todas} tanda={1} todasIguales />
      </span>
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <div className="pisos-ancho banco__desliza">
      <p className="pisos-clave">
        <span>
          <i /> lo pide por primera vez
        </span>
        <span>
          <i data-otra="" /> insiste
        </span>
      </p>
      <div className="pisos-casa">
        {estado.intentos.map((_, piso) => (
          <UnPiso key={piso} estado={estado} piso={piso} pieza={pieza} actuar={actuar} medio={medio} />
        ))}
        <LaBase estado={estado} pieza={pieza} />
      </div>
    </div>
    {medio === 'papel' ? (
      estado.avisa && <p>El de abajo avisa de que no se reintente</p>
    ) : (
      <button
        type="button"
        className="pisos-avisa"
        aria-pressed={estado.avisa}
        disabled={actuar === null}
        onClick={() => actuar?.({ tipo: 'avisa' })}
      >
        el de abajo dice «no reintentes»
      </button>
    )}
  </Dibujo>
);

export default registrarVista(mesaDeReintentos, { Vista });
