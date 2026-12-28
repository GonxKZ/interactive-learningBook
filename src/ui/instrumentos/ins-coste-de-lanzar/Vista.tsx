/**
 * Arriba, lo que cuesta una llamada con cada manera de avisar, si va bien y si falla. Los dos números de cada columna llevan
 * debajo una barra a la misma escala, y la de lanzar no deja ver la otra. Abajo, la cuenta: la raya sube un poco con cada cien
 * llamadas y cae a plomo cuando falla una. Por encima del cero gana la excepción.
 */
import { instrucciones } from '#dominio/instrumentos/ins-coste-de-lanzar/cuenta.ts';
import type { ComoAcaba, Manera } from '#dominio/instrumentos/ins-coste-de-lanzar/cuenta.ts';
import {
  costeDeLanzar,
  cuantas,
  gastadas,
  ventaja,
} from '#dominio/instrumentos/ins-coste-de-lanzar/instrumento.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';
import { alcance, camino, tramosDe } from './raya.ts';

type Props = PropsDeVista<typeof costeDeLanzar>;

const NOMBRES: Readonly<Record<Manera, string>> = { codigo: 'Códigos', excepcion: 'Lanzar' };
const MANERAS = ['codigo', 'excepcion'] as const;
const ACABAN = ['bien', 'mal'] as const;

const contadas = (cuantas: number, que: string): string =>
  `${numeroEscrito(cuantas)} ${que}${cuantas === 1 ? '' : 's'}`;

const parteDe = (esto: number, otro: number): Medidas => ({
  '--parte': esto === 0 ? 0 : esto / Math.max(esto, otro),
});

/** Dos números en columna y sus barras, para compararlos. */
function Precios({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const { niveles } = estado;
  const [ultima] = sucesos;
  const acabaDePasar = (como: ComoAcaba): '' | undefined =>
    ultima !== undefined && (como === 'bien' ? ultima.mal === 0 : ultima.mal > 0) ? '' : undefined;
  return (
    <div className="coste-precios">
      <span className="coste-niveles">{niveles === 1 ? 'Un nivel' : `${niveles} niveles`}</span>
      <span>si va bien</span>
      <span>si falla</span>
      {MANERAS.map((manera) => {
        const otra = manera === 'codigo' ? 'excepcion' : 'codigo';
        return (
          <div key={manera} className="coste-renglon">
            <span className="coste-nombre">{NOMBRES[manera]}</span>
            {ACABAN.map((como) => {
              const cuesta = instrucciones(manera, como, niveles);
              return (
                <span
                  key={como}
                  className="coste-precio"
                  data-manera={manera}
                  data-ahora={acabaDePasar(como)}
                  style={parteDe(cuesta, instrucciones(otra, como, niveles))}
                  {...pieza(`${manera}/${como}`)}
                >
                  <b data-valor>{numeroEscrito(cuesta)}</b>
                  <i aria-hidden />
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function LaCuenta({ estado, paso, pasos, pieza }: Pick<Props, 'estado' | 'paso' | 'pasos' | 'pieza'>) {
  const tope = alcance(estado, pasos);
  const raya = camino(tramosDe(estado), pasos, tope);
  const { bien, mal } = cuantas(estado);
  const medidas: Medidas = { '--va': `min(1, var(--paso, ${paso}) / ${Math.max(1, pasos)})` };
  return (
    <div className="coste-cuenta" style={medidas} {...pieza('ventaja')}>
      <p>
        <span>Por encima gana la excepción</span>
        <b>{numeroEscrito(tope)}</b>
      </p>
      <div className="coste-raya">
        <div aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* Cada mitad recorta lo suyo: encima del cero, el color de la excepción, y debajo, el de los códigos. */}
            <svg y="0" width="100" height="50" viewBox="0 0 100 50" preserveAspectRatio="none">
              <path className="coste-gana-la-excepcion" d={`${raya}V50Z`} />
            </svg>
            <svg y="50" width="100" height="50" viewBox="0 50 100 50" preserveAspectRatio="none">
              <path className="coste-ganan-los-codigos" d={`${raya}V50Z`} />
            </svg>
            <path d={raya} />
          </svg>
        </div>
      </div>
      <p>
        <span>Por debajo, los códigos</span>
        <b>{numeroEscrito(-tope)}</b>
      </p>
      <p className="coste-dicho">
        <span>
          {contadas(bien + mal, 'llamada')}, {contadas(mal, 'fallo')}
        </span>
        <span>
          ventaja de la excepción <b data-valor>{numeroEscrito(ventaja(estado))}</b>
        </span>
      </p>
    </div>
  );
}

/** Lo que han ejecutado entre todas las llamadas. */
const LosTotales = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <p className="coste-totales">
    <span>en total</span>
    {MANERAS.map((manera) => (
      <span key={manera} data-manera={manera} {...pieza(manera)}>
        <i aria-hidden /> <b data-valor>{numeroEscrito(gastadas(estado, manera))}</b>
      </span>
    ))}
  </p>
);

const Vista = ({ estado, sucesos, paso, pasos, pieza }: Props) => (
  <Dibujo paso={paso}>
    <Precios estado={estado} sucesos={sucesos} pieza={pieza} />
    <LaCuenta estado={estado} paso={paso} pasos={pasos} pieza={pieza} />
    <LosTotales estado={estado} pieza={pieza} />
  </Dibujo>
);

export default registrarVista(costeDeLanzar, {
  Vista,
  ajustes,
  // La que toca falla sola. Con esto falla la que quiera el lector.
  acciones: () => [{ tipo: 'fallar' } as const],
});
