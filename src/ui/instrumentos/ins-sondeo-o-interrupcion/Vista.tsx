/**
 * Los paquetes vienen por una cinta que no para: por el cable a la bandeja de la tarjeta y, cuando el núcleo se entera,
 * a la suya. Procesador solo hay uno. Abajo, la regla del tiempo, que los programas llenan desde una punta y el núcleo
 * desde la otra.
 */
import type { CSSProperties } from 'react';
import { mesaDeAvisos } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/instrumento.ts';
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
import {
  comoEstanLosAvisos,
  DEL_NUCLEO,
  enLaBandeja,
  loTienenLosProgramas,
  ocupacionDe,
  porLlegar,
  regla,
} from './cinta.ts';
import type { Avisos, Ocupacion } from './cinta.ts';

type Props = PropsDeVista<typeof mesaDeAvisos>;
type Dibujo = Pick<Props, 'estado' | 'pieza' | 'relacion'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const medidas = (de: Readonly<Record<`--${string}`, number>>): Medidas => de;

// — La cinta ————————————————————————————————————————————————————————————————————

/** Un paquete por el cable: un sobre cerrado. */
function Cable({ estado }: Pick<Props, 'estado'>) {
  return (
    <span className="avisos__cable" aria-hidden="true">
      {porLlegar(estado).map(({ numero, lejos }) => (
        <svg key={numero} viewBox="0 0 12 9" style={medidas({ '--lejos': lejos })}>
          <path d="M0.8 0.8H11.2V8.2H0.8ZM0.8 0.8 6 5 11.2 0.8" />
        </svg>
      ))}
    </span>
  );
}

/** Ocho sitios. En cada paquete va escrito el número con el que llegó: los que faltan en la cuenta se han perdido. */
function Sitios({ llegadas, cada }: { readonly llegadas: readonly number[]; readonly cada: number }) {
  return enLaBandeja(llegadas, cada).map((numero, lugar) => (
    <span key={lugar} data-lleno={numero === null ? undefined : ''}>
      {numero}
    </span>
  ));
}

const DE_LOS_AVISOS: Readonly<Record<Avisos, string>> = {
  avisa: '¡aviso!',
  encendidos: 'avisará',
  callados: 'callada',
  apagados: 'apagada',
};

function Campana({ estado, pieza, relacion }: Dibujo) {
  const como = comoEstanLosAvisos(estado);
  return (
    <span className="avisos__campana" data-como={como} {...pieza('aparato/avisos')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.4 12C4.6 10.8 4.6 9.4 4.7 7.6 4.9 5 6 3.6 8 3.6S11.1 5 11.3 7.6C11.4 9.4 11.4 10.8 12.6 12ZM6.8 13.6C7.3 14.5 8.7 14.5 9.2 13.6" />
        {(como === 'apagados' || como === 'callados') && <path d="M2 2 14 14.6" />}
        {como === 'avisa' && (
          <path
            d="M1.4 7C1.4 5 2.2 3.2 3.6 2M14.6 7C14.6 5 13.8 3.2 12.4 2"
            {...relacion('aparato/avisos', 'procesador')}
          />
        )}
      </svg>
      <i data-valor>{DE_LOS_AVISOS[como]}</i>
    </span>
  );
}

function Tarjeta({ estado, pieza, relacion }: Dibujo) {
  const {
    enElAparato,
    perdidos,
    configuracion: { cada },
  } = estado;
  return (
    <div className="avisos__tarjeta" {...pieza('aparato')}>
      <p>
        <strong>Tarjeta de red</strong>
      </p>
      <p>
        <i data-valor>un paquete cada {enMicrosegundos(cada)}</i>
      </p>
      <Cable estado={estado} />
      <span className="avisos__bandeja" data-de="tarjeta" {...pieza('aparato/cola')}>
        <Sitios llegadas={enElAparato} cada={cada} />
      </span>
      <p className="avisos__suelo">
        <Campana estado={estado} pieza={pieza} relacion={relacion} />
        <span data-hay={perdidos > 0 ? '' : undefined}>
          perdidos <b>{perdidos}</b>
        </span>
      </p>
    </div>
  );
}

function Nucleo({ estado, pieza, relacion }: Dibujo) {
  const {
    enElNucleo,
    tratados,
    configuracion: { cada, estrategia },
  } = estado;
  return (
    <div className="avisos__nucleo" {...pieza('nucleo')}>
      <svg className="avisos__bajada" viewBox="0 0 10 40" preserveAspectRatio="none" aria-hidden="true">
        <path
          vectorEffect="non-scaling-stroke"
          d="M9 1C2 2 1.4 8 1.4 20S2 38 9 39"
          {...relacion('aparato/cola', 'nucleo')}
        />
      </svg>
      <p>
        <strong>Núcleo</strong>
      </p>
      <p>
        <i data-valor>ha tratado {contarPaquetes(tratados)}</i>
      </p>
      <span className="avisos__bandeja" data-de="nucleo" {...pieza('nucleo/cola')}>
        <Sitios llegadas={enElNucleo} cada={cada} />
      </span>
      <p className="avisos__manera" {...pieza('nucleo/estrategia')}>
        <i data-valor>{NOMBRES[estrategia]}</i>
      </p>
    </div>
  );
}

// — El procesador y quien lo espera ——————————————————————————————————————————————————

const QUE_HACE: Readonly<Record<Ocupacion, string>> = {
  entrar: 'atiende un aviso',
  preguntar: 'pregunta si hay algo',
  tratar: 'trata un paquete',
  calcular: 'corre programas',
  ceder: 'cedido un rato',
  fin: 'se acabó el tiempo',
};

function Programas({ estado: { tiempo, ahora, ayuno }, pieza }: Omit<Dibujo, 'relacion'>) {
  return (
    <div className="avisos__programas" {...pieza('programas')}>
      <p>
        <strong>Programas</strong>
      </p>
      <p>
        <i data-valor>{enPorcentaje(tiempo.calcular, ahora)} del tiempo</i>
      </p>
      <p>
        <i>{ayuno === 0 ? '' : `parados ${enMicrosegundos(ayuno)}`}</i>
      </p>
    </div>
  );
}

function Procesador({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  const ocupacion = ocupacionDe(estado);
  return (
    <div
      className="avisos__procesador"
      data-en={loTienenLosProgramas(ocupacion) ? 'programas' : 'nucleo'}
      {...pieza('procesador')}
    >
      <strong>Procesador</strong>
      <i data-valor>{QUE_HACE[ocupacion]}</i>
      <b>{enMicrosegundos(estado.ahora)}</b>
    </div>
  );
}

/** Donde encaja el procesador. El de los programas, vacío, es lo que esperan. */
function Sitio({ de, union }: { readonly de: string; readonly union?: ReturnType<Props['relacion']> }) {
  return (
    <svg
      className="avisos__sitio"
      data-de={de}
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect x="0.5" y="0.5" width="99" height="39" vectorEffect="non-scaling-stroke" {...union} />
    </svg>
  );
}

// — La regla ————————————————————————————————————————————————————————————————————

const EN_LA_REGLA: Readonly<Record<Exclude<Tarea, 'calcular'>, string>> = {
  entrar: 'entrar',
  preguntar: 'preguntar',
  tratar: 'tratar',
};

function Regla({ estado }: Pick<Props, 'estado'>) {
  const { tiempo } = estado;
  return (
    <div className="avisos__regla">
      <p>
        <span>programas {enMicrosegundos(tiempo.calcular)}</span>
        <span>núcleo {enMicrosegundos(tiempo.entrar + tiempo.preguntar + tiempo.tratar)}</span>
      </p>
      <div>
        {regla(estado).map(({ tarea, desde, mide }) => (
          <span
            key={tarea}
            data-tarea={tarea}
            data-nada={mide === 0 ? '' : undefined}
            style={medidas({ '--desde': desde, '--mide': mide })}
          />
        ))}
      </div>
      <p>
        {DEL_NUCLEO.map((tarea) => (
          <span key={tarea}>
            <i data-tarea={tarea} /> {EN_LA_REGLA[tarea]} {enMicrosegundos(tiempo[tarea])}
          </span>
        ))}
      </p>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————————

function Vista({ estado, pieza, relacion, medio }: Props) {
  const conLosProgramas = loTienenLosProgramas(ocupacionDe(estado));
  return (
    <div className="avisos banco__desliza" data-medio={medio}>
      <Tarjeta estado={estado} pieza={pieza} relacion={relacion} />
      <Programas estado={estado} pieza={pieza} />
      {conLosProgramas ? (
        <Sitio de="programas" />
      ) : (
        <Sitio de="programas" union={relacion('programas', 'nucleo')} />
      )}
      <Nucleo estado={estado} pieza={pieza} relacion={relacion} />
      <Sitio de="nucleo" />
      <Procesador estado={estado} pieza={pieza} />
      <Regla estado={estado} />
    </div>
  );
}

// — Lo que se mueve en cada paso ————————————————————————————————————————————————————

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
