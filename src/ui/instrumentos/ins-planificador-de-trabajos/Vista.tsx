/**
 * Arriba, los hilos, con lo que acaba de hacer cada uno. Debajo, las fibras: una ficha llena la tiene un hilo, una rayada
 * está parada con un trabajo a medias, y dentro pone cuántos le faltan. Las rayadas son las que se acaban. Sin fibras hay
 * una ficha por hilo, y la rayada es la pila de uno que duerme.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelPlanificador } from '#dominio/instrumentos/ins-planificador-de-trabajos/instrumento.ts';
import { cuantasFibras } from '#dominio/instrumentos/ins-planificador-de-trabajos/motor.ts';
import type { Hecho } from '#dominio/instrumentos/ins-planificador-de-trabajos/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes, TOPES } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelPlanificador>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

const hastaN = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, cual) => cual + 1);

const MARCAS: Readonly<Record<Hecho, Marca | undefined>> = {
  nada: 'apagada',
  'lanza-todo': 'usada',
  lanza: 'usada',
  hijo: undefined,
  sigue: undefined,
  'acaba-todo': undefined,
  'sin-fibra': 'mal',
  'se-duerme': undefined,
  duerme: undefined,
};
const DORMIDO: readonly Hecho[] = ['se-duerme', 'duerme'];

const valorDe = (estado: Props['estado'], id: IdPieza): string =>
  mesaDelPlanificador.motor.examinar(estado, id)?.valor ?? '';

function Hilos({ estado, pieza }: DeEstado) {
  return (
    <div className="fibras-hilos">
      {hastaN(TOPES.hilos).map((cual) => {
        const hilo = estado.hilos[cual - 1];
        if (hilo === undefined) return <span key={cual} className="fibras-hilo" aria-hidden />;
        const id = `hilo/${String(cual)}`;
        return (
          <span
            key={cual}
            className="fibras-hilo formas-caja"
            data-marca={MARCAS[hilo.hace]}
            data-duerme={DORMIDO.includes(hilo.hace) ? '' : undefined}
            {...pieza(id)}
          >
            <small>hilo {cual}</small>
            <b data-valor>{valorDe(estado, id)}</b>
          </span>
        );
      })}
    </div>
  );
}

function Fibras({ estado, pieza }: DeEstado) {
  return (
    <div className="fibras-todas">
      {hastaN(TOPES.fibras).map((cual) => {
        if (cual > cuantasFibras(estado.configuracion))
          return <span key={cual} className="fibras-ficha" aria-hidden />;
        const id = `fibra/${String(cual)}`;
        const parada = estado.paradas.find(({ fibra }) => fibra === cual);
        const como =
          parada === undefined
            ? estado.libres.includes(cual)
              ? 'libre'
              : 'corre'
            : parada.quedan === 0
              ? 'lista'
              : 'parada';
        return (
          <span key={cual} className="fibras-ficha formas-caja" data-como={como} {...pieza(id)}>
            {como !== 'libre' && <b data-valor>{valorDe(estado, id)}</b>}
          </span>
        );
      })}
    </div>
  );
}

function Vista({ estado, paso, pieza }: Props) {
  const renglon = (id: 'fibras' | 'cola') => (
    <p className="fibras-renglon" {...pieza(id)}>
      <span>{mesaDelPlanificador.motor.examinar(estado, id)?.nombre}</span>{' '}
      <b data-valor>{valorDe(estado, id)}</b>
    </p>
  );
  return (
    <Dibujo paso={paso}>
      <div className="fibras">
        <Hilos estado={estado} pieza={pieza} />
        {renglon('fibras')}
        <Fibras estado={estado} pieza={pieza} />
        {renglon('cola')}
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelPlanificador, { Vista, ajustes, ajustables });
