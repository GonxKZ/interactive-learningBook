/**
 * Arriba, los programas. En medio, el núcleo, y abajo, la tarjeta de red. Los paquetes entran por el cable y van subiendo de
 * bandeja en bandeja. Procesador solo hay uno, y baja o sube según quién lo tenga. Al pie, la regla del tiempo, que los
 * programas llenan desde una punta y el núcleo desde la otra.
 */
import { mesaDeAvisos } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/instrumento.ts';
import { DURACION } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/maquina.ts';
import type {
  Configuracion,
  Estado,
  Estrategia,
  Tarea,
} from '#dominio/instrumentos/ins-sondeo-o-interrupcion/maquina.ts';
import {
  contarPaquetes,
  enMicrosegundos,
  enPorcentaje,
  NOMBRES,
} from '#dominio/instrumentos/ins-sondeo-o-interrupcion/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import {
  comoEstanLosAvisos,
  enLaBandeja,
  loTienenLosProgramas,
  ocupacionDe,
  porLlegar,
  regla,
} from './cinta.ts';
import type { Avisos, Ocupacion } from './cinta.ts';

type Props = PropsDeVista<typeof mesaDeAvisos>;
type Parte = Pick<Props, 'estado' | 'pieza'>;
type ConAnterior = Parte & Pick<Props, 'anterior'>;

const con = (medidas: Medidas): Medidas => medidas;
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

/** Un paquete es un sobre cerrado. */
const Sobre = ({ style, className }: { readonly style?: Medidas; readonly className?: string }) => (
  <svg viewBox="0 0 12 9" className={className} style={style} aria-hidden="true">
    <path d="M0.8 0.8H11.2V8.2H0.8ZM0.8 0.8 6 5 11.2 0.8" />
  </svg>
);

/** Ocho sitios. Cada paquete lleva el número con el que llegó, y los que faltan en la cuenta se han perdido. */
const Sitios = ({
  de,
  estado,
  anterior,
}: Omit<ConAnterior, 'pieza'> & { readonly de: 'enElAparato' | 'enElNucleo' }) =>
  enLaBandeja(de, estado, anterior).map((puesto, lugar) => (
    <span key={lugar}>
      {puesto !== null && <b style={con({ '--desde': puesto.desde })}>{puesto.numero}</b>}
    </span>
  ));

// — Los programas y el núcleo ——————————————————————————————————————————————————————————————————————————

const Programas = ({ estado: { tiempo, ahora, ayuno }, pieza }: Parte) => (
  <div className="avisos__quien" data-es="programas" {...pieza('programas')}>
    <strong>Programas</strong>
    <span data-valor>{enPorcentaje(tiempo.calcular, ahora)} del tiempo</span>
    <span data-espera={si(ayuno > 0)}>
      {ayuno === 0 ? 'sin esperar' : `parados ${enMicrosegundos(ayuno)}`}
    </span>
  </div>
);

const Nucleo = ({ estado: { tratados }, pieza }: Parte) => (
  <div className="avisos__quien" data-es="nucleo" {...pieza('nucleo')}>
    <strong>Núcleo</strong>
    <span data-valor>ha tratado {tratados}</span>
  </div>
);

const QUE_HACE: Readonly<Record<Ocupacion, string>> = {
  entrar: 'atiende un aviso',
  preguntar: 'pregunta si hay',
  tratar: 'trata un paquete',
  calcular: 'corre programas',
  ceder: 'cedido un rato',
  fin: 'se acabó',
};

const estaArriba = (estado: Estado): boolean => loTienenLosProgramas(ocupacionDe(estado));

/** Una ficha con sus patillas. Está en el hueco de quien lo tiene, y el otro se queda vacío. */
function Procesador({ estado, anterior, pieza }: ConAnterior) {
  const arriba = estaArriba(estado);
  const venia = anterior === null ? arriba : estaArriba(anterior);
  return (
    <div
      className="avisos__procesador"
      data-en={arriba ? 'programas' : 'nucleo'}
      style={con({ '--venia': Number(arriba) - Number(venia) })}
      {...pieza('procesador')}
    >
      <span>Procesador</span>
      <b data-valor>{QUE_HACE[ocupacionDe(estado)]}</b>
    </div>
  );
}

// — La tarjeta ————————————————————————————————————————————————————————————————————————————————————————

const DE_LOS_AVISOS: Readonly<Record<Avisos, string>> = {
  avisa: '¡aviso!',
  encendidos: 'avisará',
  callados: 'callada',
  apagados: 'apagada',
};

function Campana({ estado, pieza }: Parte) {
  const como = comoEstanLosAvisos(estado);
  return (
    <span className="avisos__campana" data-como={como} {...pieza('aparato/avisos')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.4 12C4.6 10.8 4.6 9.4 4.7 7.6 4.9 5 6 3.6 8 3.6S11.1 5 11.3 7.6C11.4 9.4 11.4 10.8 12.6 12ZM6.8 13.6C7.3 14.5 8.7 14.5 9.2 13.6" />
        {(como === 'apagados' || como === 'callados') && <path d="M2 2 14 14.6" />}
        {como === 'avisa' && <path d="M1.4 7C1.4 5 2.2 3.2 3.6 2M14.6 7C14.6 5 13.8 3.2 12.4 2" />}
      </svg>
      <span data-valor>{DE_LOS_AVISOS[como]}</span>
    </span>
  );
}

function Tarjeta({ estado, anterior, pieza }: ConAnterior) {
  const { perdidos, configuracion } = estado;
  return (
    <div className="avisos__tarjeta" {...pieza('aparato')}>
      <div className="avisos__placa">
        <span className="avisos__bandeja" {...pieza('aparato/cola')}>
          <Sitios de="enElAparato" estado={estado} anterior={anterior} />
        </span>
        <span className="avisos__pie">
          <Campana estado={estado} pieza={pieza} />
          <span className="avisos__perdidos" data-hay={si(perdidos > 0)}>
            <Sobre />
            perdidos <b>{perdidos}</b>
          </span>
        </span>
      </div>
      <span className="avisos__cable" aria-hidden="true">
        {porLlegar(estado, anterior).map(({ numero, lejos, antes }) => (
          <Sobre key={numero} style={con({ '--lejos': lejos, '--antes': antes })} />
        ))}
      </span>
      <p className="avisos__ritmo">
        <strong>Tarjeta de red</strong>
        <span data-valor>un paquete cada {enMicrosegundos(configuracion.cada)}</span>
      </p>
    </div>
  );
}

// — La regla ——————————————————————————————————————————————————————————————————————————————————————————

const EN_LA_REGLA: Readonly<Record<Tarea, string>> = {
  calcular: 'programas',
  entrar: 'entrar',
  preguntar: 'preguntar',
  tratar: 'tratar',
};

function Regla({ estado, anterior }: Omit<ConAnterior, 'pieza'>) {
  const deAntes = new Map(regla(anterior ?? estado).map((trozo) => [trozo.tarea, trozo]));
  const trozos = regla(estado);
  return (
    <div className="avisos__regla">
      <p>
        Han pasado <b>{enMicrosegundos(estado.ahora)}</b> de {enMicrosegundos(DURACION)}
      </p>
      <div className="avisos__tiempo" aria-hidden="true">
        {trozos.map(({ tarea, desde, mide }) => (
          <span
            key={tarea}
            data-tarea={tarea}
            data-nada={si(mide === 0)}
            style={con({
              '--desde': desde,
              '--mide': mide,
              '--desde-antes': deAntes.get(tarea)?.desde ?? desde,
              '--mide-antes': deAntes.get(tarea)?.mide ?? mide,
            })}
          />
        ))}
      </div>
      <div className="avisos__clave">
        {trozos.map(({ tarea }) => (
          <span key={tarea}>
            <i data-tarea={tarea} aria-hidden="true" /> {EN_LA_REGLA[tarea]}{' '}
            {enMicrosegundos(estado.tiempo[tarea])}
          </span>
        ))}
      </div>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————————————————————————————

function Vista({ estado, anterior, paso, pieza, relacion }: Props) {
  const arriba = estaArriba(estado);
  const avisando = comoEstanLosAvisos(estado) === 'avisa';
  const suben =
    anterior !== null && estado.enElNucleo.some((llegada) => !anterior.enElNucleo.includes(llegada));
  return (
    <Dibujo paso={paso}>
      <div className="avisos" style={con({ '--este-paso': paso })}>
        <i className="avisos__suelo" aria-hidden="true" />
        <i className="avisos__hueco" data-de="nucleo" aria-hidden="true" />
        {/* Vacío, es lo que esperan los programas. */}
        <i
          className="avisos__hueco"
          data-de="programas"
          {...(arriba ? { 'aria-hidden': true } : relacion('programas', 'nucleo'))}
        />
        <Procesador estado={estado} anterior={anterior} pieza={pieza} />
        <Programas estado={estado} pieza={pieza} />
        <Nucleo estado={estado} pieza={pieza} />
        <p className="avisos__manera">
          <span {...pieza('nucleo/estrategia')}>
            <span data-valor>{NOMBRES[estado.configuracion.estrategia]}</span>
          </span>
        </p>
        <span className="avisos__bandeja" data-de="nucleo" {...pieza('nucleo/cola')}>
          <Sitios de="enElNucleo" estado={estado} anterior={anterior} />
        </span>
        <i className="avisos__subida" data-suben={si(suben)} {...relacion('aparato/cola', 'nucleo')} />
        <Tarjeta estado={estado} anterior={anterior} pieza={pieza} />
        {/* El hilo de la campana, que llega hasta el procesador esté donde esté. */}
        <i className="avisos__hilo" data-en={arriba ? 'programas' : 'nucleo'} aria-hidden="true" />
        {avisando && (
          <i
            className="avisos__hilo"
            data-en={arriba ? 'programas' : 'nucleo'}
            {...relacion('aparato/avisos', 'procesador')}
          />
        )}
        <Regla estado={estado} anterior={anterior} />
      </div>
    </Dibujo>
  );
}

// — Lo que se mueve en cada paso ————————————————————————————————————————————————————————————————————————

function viajesDe({ que: { tarea, cuanto, paquetes } }: Suceso, anterior: Estado): readonly Viaje[] {
  if (cuanto === 0) return [];
  const suben: readonly Viaje[] =
    paquetes === 0
      ? []
      : [
          {
            desde: 'aparato/cola',
            hacia: 'nucleo/cola',
            que: contarPaquetes(paquetes),
            tramo: [0.4, 1],
          },
        ];
  switch (tarea) {
    case 'entrar':
      return [{ desde: 'aparato/avisos', hacia: 'procesador', que: 'aviso', tramo: [0, 0.4] }, ...suben];
    case 'preguntar':
      return [{ desde: 'nucleo', hacia: 'aparato/cola', que: '¿hay algo?', tramo: [0, 0.4] }, ...suben];
    case 'tratar': {
      const [llegada] = anterior.enElNucleo;
      return llegada === undefined || paquetes === 0
        ? []
        : [
            {
              desde: 'nucleo/cola',
              hacia: 'procesador',
              que: `el ${llegada / anterior.configuracion.cada}`,
            },
          ];
    }
    case 'calcular':
      return [{ desde: 'procesador', hacia: 'programas', que: enMicrosegundos(cuanto) }];
  }
}

const esEstrategia = (valor: string): valor is Estrategia => valor in NOMBRES;
/** De tres cuartos de microsegundo, que ahoga a cualquiera, a dieciséis microsegundos. */
const RITMOS = [3, 4, 5, 6, 8, 12, 16, 32, 64] as const;

export default registrarVista(mesaDeAvisos, {
  Vista,
  viajes: ({ sucesos, anterior }) => sucesos.flatMap((suceso) => viajesDe(suceso, anterior)),
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'estrategia',
      rotulo: 'El núcleo se entera con',
      opciones: Object.entries(NOMBRES).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ estrategia }) => estrategia,
      poner: (configuracion, valor): Configuracion =>
        esEstrategia(valor) ? { ...configuracion, estrategia: valor } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'cada',
      rotulo: 'Llega un paquete cada',
      opciones: RITMOS.map((cada) => ({ valor: String(cada), rotulo: enMicrosegundos(cada) })),
      leer: ({ cada }) => String(cada),
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        cada: RITMOS.find((cada) => String(cada) === valor) ?? configuracion.cada,
      }),
    },
  ],
});
