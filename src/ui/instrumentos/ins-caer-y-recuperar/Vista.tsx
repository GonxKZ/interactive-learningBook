/**
 * Arriba, el registro, un sello por apunte. Los que ya están en el disco van seguidos y los que solo están en la memoria, con el
 * borde partido: son los que se pierden con la luz. Debajo, una columna por página, con la de la memoria encima de la del disco,
 * y las dos tablas.
 *
 * Al recuperarse, una marca recorre el registro hacia delante dos veces y otra hacia atrás. Con la luz cortada, lo que estaba en
 * la memoria deja su hueco.
 */
import type { ReactNode } from 'react';
import {
  CUENTAS,
  elFinal,
  laSiguiente,
  PAGINAS,
  POR_PAGINA,
} from '#dominio/instrumentos/ins-caer-y-recuperar/aries.ts';
import type { Clase, Fila, Pagina } from '#dominio/instrumentos/ins-caer-y-recuperar/aries.ts';
import {
  lasActivas,
  lasQueVuelven,
  lasSucias,
  mesaDeRecuperar,
  NOMBRE_DE_FASE,
  sePuedeCortar,
} from '#dominio/instrumentos/ins-caer-y-recuperar/instrumento.ts';
import type { Configuracion, Estado, Fase } from '#dominio/instrumentos/ins-caer-y-recuperar/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeRecuperar>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — En qué está ————————————————————————————————————————————————————————————————— */

const FASES: readonly Fase[] = ['trabaja', 'analiza', 'rehace', 'deshace'];

function LaFase({ estado: { fase }, pieza }: Con<'estado' | 'pieza'>) {
  return (
    <div className="aries-fases" data-fase={fase} {...pieza('fase')}>
      {fase === 'apagado' || fase === 'listo' ? (
        <b data-sola="">{NOMBRE_DE_FASE[fase]}</b>
      ) : (
        FASES.map((una) => (
          <b key={una} data-puesta={una === fase ? '' : undefined}>
            {NOMBRE_DE_FASE[una]}
          </b>
        ))
      )}
    </div>
  );
}

/* — El registro ————————————————————————————————————————————————————————————————— */

/** Todos los que puede llegar a haber, se corte donde se corte. */
const CABEN = 20;

/** El dibujo de cada clase de apunte. */
const SELLO: Readonly<Record<Clase, string>> = {
  cambio: 'M3 9h10M10 6l3 3-3 3',
  compensa: 'M13 9H3M6 6L3 9l3 3',
  confirma: 'M3 9l3 3 7-7',
  fin: 'M4 5l8 8M12 5l-8 8',
  punto: 'M4 4v10M4 4h7',
  activa: 'M8 6v6',
  sucia: 'M5 9h6',
  'fin-punto': 'M12 4v10M12 4H5',
};

const ElSello = ({ clase }: { readonly clase: Clase }): ReactNode => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d={SELLO[clase]} />
  </svg>
);

/** Qué quiere decir cada dibujo, menos los del punto de control, que llevan otro fondo. */
const CLAVE = [
  { clase: 'cambio', dice: 'cambia' },
  { clase: 'confirma', dice: 'confirma' },
  { clase: 'compensa', dice: 'deshace' },
  { clase: 'fin', dice: 'acaba' },
] as const satisfies readonly { readonly clase: Clase; readonly dice: string }[];
const LaClave = (): ReactNode => (
  <p className="aries-clave">
    {CLAVE.map(({ clase, dice }) => (
      <span key={clase}>
        <ElSello clase={clase} />
        {dice}
      </span>
    ))}
  </p>
);

/** El apunte que se está mirando. */
function elQueSeMira(estado: Estado, sucesos: Props['sucesos']): number | null {
  const [suceso] = sucesos;
  if (suceso?.tipo !== 'pasa') return null;
  const { antes } = suceso;
  switch (antes.fase) {
    case 'analiza':
    case 'rehace':
      return antes.lee;
    case 'deshace':
      return laSiguiente(antes.quedan)?.lsn ?? null;
    case 'trabaja':
      return elFinal(estado.aries);
    case 'apagado':
    case 'listo':
      return null;
  }
}

function ElRegistro({ estado, sucesos, pieza }: Con<'estado' | 'sucesos' | 'pieza'>) {
  const { registro, seguro } = estado.aries;
  const mira = elQueSeMira(estado, sucesos);
  return (
    <div className="aries-registro" {...pieza('registro')}>
      {Array.from({ length: CABEN }, (_, i) => {
        const apunte = registro[i];
        if (apunte === undefined) return <i key={i} />;
        const { lsn, clase, tx } = apunte;
        return (
          <span
            key={i}
            data-clase={clase}
            data-tx={tx === 0 ? undefined : tx}
            data-suelto={lsn > seguro ? '' : undefined}
            data-mira={lsn === mira ? '' : undefined}
            data-actual={lsn === mira ? '' : undefined}
            {...pieza(`apunte/${lsn}`)}
          >
            <b>{lsn}</b>
            <span>
              {tx === 0 ? null : <small>T{tx}</small>}
              <ElSello clase={clase} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

/* — Las páginas ————————————————————————————————————————————————————————————————— */

function UnaPagina({
  pagina,
  donde,
  otra,
  vuelve,
  pieza,
}: {
  readonly pagina: Pagina;
  readonly donde: 'memoria' | 'disco';
  /** La misma en el otro sitio, para señalar lo que no coincide. */
  readonly otra: Pagina | undefined;
  readonly vuelve: boolean;
} & Con<'pieza'>) {
  const { numero, lsn, saldos } = pagina;
  return (
    <span
      className="aries-pagina"
      data-donde={donde}
      data-vuelve={vuelve ? '' : undefined}
      {...pieza(`${donde}/${numero}`)}
    >
      <small>
        página {numero} <b>LSN {lsn}</b>
      </small>
      {saldos.map((saldo, hueco) => (
        <span key={hueco} data-distinto={otra !== undefined && otra.saldos[hueco] !== saldo ? '' : undefined}>
          {CUENTAS[numero * POR_PAGINA + hueco]} <b>{saldo}</b>
        </span>
      ))}
    </span>
  );
}

function LasPaginas({ estado, sucesos, pieza }: Con<'estado' | 'sucesos' | 'pieza'>) {
  const { aries, fase } = estado;
  const [suceso] = sucesos;
  const vuelven = suceso?.tipo === 'pasa' ? lasQueVuelven(suceso.antes.aries, aries) : [];
  return (
    <div className="aries-paginas">
      <div className="aries-fila" data-sin-luz={fase === 'apagado' ? '' : undefined} {...pieza('memoria')}>
        <p>memoria</p>
        {PAGINAS.map((numero) => {
          const suya = aries.memoria.find((una) => una.numero === numero);
          return suya === undefined ? (
            <i key={numero} className="aries-hueco" />
          ) : (
            <UnaPagina
              key={numero}
              pagina={suya}
              donde="memoria"
              otra={aries.disco[numero]}
              vuelve={false}
              pieza={pieza}
            />
          );
        })}
      </div>
      <div className="aries-fila" {...pieza('disco')}>
        <p>disco</p>
        {aries.disco.map((suya) => (
          <UnaPagina
            key={suya.numero}
            pagina={suya}
            donde="disco"
            otra={undefined}
            vuelve={vuelven.includes(suya.numero)}
            pieza={pieza}
          />
        ))}
      </div>
    </div>
  );
}

/* — Las dos tablas —————————————————————————————————————————————————————————————— */

const enFilas = (tabla: readonly Fila[], quien: string): string =>
  tabla.length === 0 ? 'ninguna' : tabla.map(({ cual, lsn }) => `${quien}${cual} (${lsn})`).join(', ');

function LasTablas({ estado, pieza }: Con<'estado' | 'pieza'>) {
  return (
    <div className="aries-tablas">
      <p {...pieza('activas')}>
        <small>activas</small> <b>{enFilas(lasActivas(estado), 'T')}</b>
      </p>
      <p {...pieza('sucias')}>
        <small>sucias</small> <b>{enFilas(lasSucias(estado), 'pág. ')}</b>
      </p>
    </div>
  );
}

const Vista = ({ estado, sucesos, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <LaFase estado={estado} pieza={pieza} />
    <div className="aries-ancho banco__desliza">
      <ElRegistro estado={estado} sucesos={sucesos} pieza={pieza} />
      <LaClave />
      <LasPaginas estado={estado} sucesos={sucesos} pieza={pieza} />
    </div>
    <LasTablas estado={estado} pieza={pieza} />
    {medio === 'pantalla' && (
      <button
        type="button"
        className="aries-corta"
        disabled={actuar === null || !sePuedeCortar(estado)}
        onClick={() => actuar?.({ tipo: 'corta' })}
      >
        corta la luz
      </button>
    )}
  </Dibujo>
);

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'historia',
    rotulo: 'La historia',
    clase: 'elegir',
    opciones: [
      { valor: 'capitulo', rotulo: 'La del capítulo' },
      { valor: 'cuatro-cambios', rotulo: 'Cuatro cambios sin confirmar' },
    ],
    leer: ({ historia }) => historia,
    poner: (_, valor) => ({ historia: valor === 'capitulo' ? 'capitulo' : 'cuatro-cambios' }),
  },
];

export default registrarVista(mesaDeRecuperar, { Vista, ajustes, ajustables: ['la-del-capitulo'] });
