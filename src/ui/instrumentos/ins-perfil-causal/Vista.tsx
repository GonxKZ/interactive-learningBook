/**
 * Varios hilos en la misma ronda, cada uno en su carril y todos con el mismo reloj. El que acaba espera en una línea de
 * puntos, y desde el último baja la raya que cierra la ronda. Debajo están las pausas que se han repartido, en el momento
 * de cada una, y la ronda con ellas apartadas al final: lo que queda es lo que habría durado. Aparte, la barra que
 * enseñaría un perfil, que reparte el tiempo de procesador y no sabe quién espera a quién.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  acabada,
  libreEn,
  momento,
  pausas,
  sinPausas,
  trabajado,
  tramosDe,
} from '#dominio/instrumentos/ins-perfil-causal/estado.ts';
import type { Hilo, Nombre } from '#dominio/instrumentos/ins-perfil-causal/estado.ts';
import { mesaDelPerfilCausal } from '#dominio/instrumentos/ins-perfil-causal/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo, Frase } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDelPerfilCausal>;
type Con = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

const ID = { A: 'hilo-a', B: 'hilo-b', C: 'hilo-c' } as const satisfies Record<Nombre, IdPieza>;

/** Lo que mide el eje en todas las escenas: así se ve que las rondas del capítulo se van acortando. */
const EJE = 16;
const NUMEROS = [0, 4, 8, 12, 16] as const;

const quedan = (hilo: Hilo): number => hilo.trozos - tramosDe(hilo, 'trabaja').length;

/** Las filas van una debajo de otra, y las rayas, por encima de todas. */
const enLaFila = (fila: number): Medidas => ({ '--fila': fila });

const enElEje = (desde: number, hasta: number): Medidas => ({
  '--desde': desde / EJE,
  '--dura': (hasta - desde) / EJE,
});

/** Los trozos que le quedan, uno detrás de otro desde donde está. */
const pendientes = (hilo: Hilo): readonly { readonly desde: number; readonly hasta: number }[] =>
  Array.from({ length: quedan(hilo) }, (_, cual) => ({
    desde: libreEn(hilo) + cual * hilo.dura,
    hasta: libreEn(hilo) + (cual + 1) * hilo.dura,
  }));

/* — Los carriles ————————————————————————————————————————————————————————————————— */

function Carril({
  hilo,
  fila,
  pieza,
  conPendientes,
  ultimo,
}: Pick<Props, 'pieza'> & {
  readonly hilo: Hilo;
  readonly fila: number;
  readonly conPendientes: boolean;
  /** Es el que se ha movido en este paso. */
  readonly ultimo: boolean;
}) {
  const { nombre, dura, tramos, acabado } = hilo;
  const faltan = quedan(hilo);
  return (
    <span className="causal__fila" data-hilo={nombre} style={enLaFila(fila)} {...pieza(ID[nombre])}>
      <span className="causal__quien">
        <b>{nombre}</b>
        <small data-valor>
          {faltan > 0 ? `${trabajado(hilo)} de ${trabajado(hilo) + faltan * dura}` : `${trabajado(hilo)} ms`}
        </small>
      </span>
      <span className="causal__via">
        {conPendientes &&
          pendientes(hilo).map(({ desde, hasta }) => (
            <i key={desde} className="causal__rato" data-rato="pendiente" style={enElEje(desde, hasta)} />
          ))}
        {tramos.map(({ tipo, desde, hasta }, cual) => (
          <i
            key={desde}
            className="causal__rato"
            data-rato={tipo}
            data-ultimo={ultimo && cual === tramos.length - 1 ? '' : undefined}
            style={enElEje(desde, hasta)}
          >
            {tipo === 'trabaja' && <b>{hasta - desde}</b>}
          </i>
        ))}
        {acabado && <i className="causal__llegada" style={enElEje(libreEn(hilo), libreEn(hilo))} />}
      </span>
    </span>
  );
}

/** Lo que se ha repartido, cada pausa en el momento en que acaba el trozo que se perdona. */
function Pausas({ estado, pieza }: Pick<Con, 'estado' | 'pieza'>) {
  const { perdon, hilos } = estado;
  const repartidas = hilos
    .filter(({ nombre }) => nombre === perdon?.a)
    .flatMap((hilo) => tramosDe(hilo, 'trabaja').map(({ hasta }) => hasta));
  return (
    <span className="causal__fila" style={enLaFila(hilos.length)} {...pieza('pausas')}>
      <span className="causal__quien">
        pausas
        <small data-valor>{pausas(estado)} ms</small>
      </span>
      <span className="causal__via" data-vacia={perdon === null ? '' : undefined}>
        {repartidas.map((cuando) => (
          <i
            key={cuando}
            className="causal__rato"
            data-rato="parado"
            style={enElEje(cuando - (perdon?.ms ?? 0), cuando)}
          />
        ))}
      </span>
    </span>
  );
}

function Ronda({ estado, pieza }: Pick<Con, 'estado' | 'pieza'>) {
  const fin = acabada(estado);
  const dura = momento(estado);
  const queda = fin ? sinPausas(estado) : dura;
  return (
    <span
      className="causal__fila"
      data-fin={fin ? '' : undefined}
      style={enLaFila(estado.hilos.length + 1)}
      {...pieza('ronda')}
    >
      <span className="causal__quien">
        ronda
        <small data-valor>{dura} ms</small>
      </span>
      <span className="causal__via">
        {queda > 0 && (
          <i className="causal__rato" data-rato="ronda" style={enElEje(0, queda)}>
            {fin && queda < dura && <b>{queda} ms</b>}
          </i>
        )}
        {queda < dura && <i className="causal__rato" data-rato="parado" style={enElEje(queda, dura)} />}
      </span>
    </span>
  );
}

/** Las rayas de los que ya han acabado: esperan hasta el final de la ronda y bajan a ella. */
function Rayas({ estado, relacion }: Pick<Con, 'estado' | 'relacion'>) {
  const { hilos, perdon } = estado;
  const filas = hilos.length + 2;
  const fin = momento(estado);
  const perdonado = hilos.findIndex(({ nombre }) => nombre === perdon?.a);
  const suyos = hilos[perdonado];
  return (
    <svg className="causal__rayas" viewBox={`0 0 ${EJE} ${filas}`} preserveAspectRatio="none" aria-hidden>
      {suyos !== undefined && (
        <path
          className="causal__reparte"
          d={tramosDe(suyos, 'trabaja')
            .map(({ hasta }) => `M${hasta} ${perdonado + 0.84}V${hilos.length + 0.16}`)
            .join('')}
          {...relacion(ID[suyos.nombre], 'pausas')}
        />
      )}
      {hilos.map(
        (hilo, fila) =>
          hilo.acabado && (
            <path
              key={hilo.nombre}
              data-ultimo={acabada(estado) && libreEn(hilo) === fin ? '' : undefined}
              d={`M${libreEn(hilo)} ${fila + 0.5}H${fin}V${filas - 0.84}`}
              {...relacion(ID[hilo.nombre], 'ronda')}
            />
          ),
      )}
    </svg>
  );
}

/* — Lo que diría un perfil —————————————————————————————————————————————————————————— */

function Perfil({ estado: { hilos }, pieza }: Pick<Con, 'estado' | 'pieza'>) {
  const total = hilos.reduce((cuanto, hilo) => cuanto + trabajado(hilo), 0);
  return (
    <div className="causal__perfil" {...pieza('perfil')}>
      <span className="formas__titulo">En un perfil, el tiempo de procesador</span>
      <span className="causal__reparto" data-vacio={total === 0 ? '' : undefined}>
        {hilos.map((hilo) => {
          const parte = total === 0 ? 0 : trabajado(hilo) / total;
          const suya: Medidas = { '--parte-de': parte };
          return (
            parte > 0 && (
              <i key={hilo.nombre} data-hilo={hilo.nombre} style={suya}>
                {hilo.nombre} <b>{Math.round(100 * parte)}&nbsp;%</b>
              </i>
            )
          );
        })}
      </span>
    </div>
  );
}

function Vista({ estado, escena, sucesos, paso, pieza, relacion }: Props) {
  const { hilos, mejoras } = estado;
  const suceso = sucesos.at(-1);
  const seMueve = suceso !== undefined && 'hilo' in suceso ? suceso.hilo : null;
  const libre = escena === 'libre';
  const filas: Medidas = { '--filas': hilos.length + 2 };
  return (
    <Dibujo paso={paso} mira="[data-ultimo]">
      <div className="causal__carrera" style={filas}>
        {hilos.map((hilo, fila) => (
          <Carril
            key={hilo.nombre}
            hilo={hilo}
            fila={fila}
            pieza={pieza}
            conPendientes={libre}
            ultimo={hilo.nombre === seMueve}
          />
        ))}
        <Pausas estado={estado} pieza={pieza} />
        <Ronda estado={estado} pieza={pieza} />
        <Rayas estado={estado} relacion={relacion} />
        <span className="causal__eje" aria-hidden>
          {NUMEROS.map((numero) => (
            <i key={numero} style={enElEje(numero, numero)}>
              {numero}
            </i>
          ))}
        </span>
      </div>
      <Perfil estado={estado} pieza={pieza} />
      {libre && (
        <Frase>
          Mejoras repartidas: <b>{mejoras}</b>
        </Frase>
      )}
    </Dibujo>
  );
}

export default registrarVista(mesaDelPerfilCausal, {
  Vista,
  // En las escenas de dos hilos se comparan dos rondas ya preparadas. Las mejoras se reparten en la de tres.
  acciones: ({ hilos }) =>
    hilos.length < 3
      ? []
      : hilos
          .filter((hilo) => hilo.dura > 1 && quedan(hilo) > 0)
          .map(({ nombre }) => ({ tipo: 'mejorar', hilo: nombre })),
});
