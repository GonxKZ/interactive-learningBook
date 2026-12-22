import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { cerradas } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/cronograma.ts';
import type { Estado, Peticion } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/cronograma.ts';
import {
  COMO_MUCHO,
  escribirFuentes,
  leerFuentes,
} from '#dominio/instrumentos/ins-cronograma-de-interrupciones/fuentes-escritas.ts';
import { mesaDelCronograma } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/instrumento.ts';
import type { Ocurrido } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import {
  cuantosMarcos,
  deLaFuente,
  delPrograma,
  delProcesador,
  deMasAMenosUrgente,
  deQuienEsCadaMarco,
  numerados,
} from './geometria.ts';
import type { Bloque, Calle, Trecho } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelCronograma>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const enElTiempo = ({ desde, hasta }: Trecho): Medidas => ({ '--desde': desde, '--dura': hasta - desde });

/** Hacia dónde van las ocho palabras. Al encadenar no se mueven. */
const SENTIDO: Readonly<Partial<Record<Bloque['hace'], string>>> = { apila: '↓', desapila: '↑' };

/** Lo que el procesador tiene entre manos ahora, aunque acabe de empezar y su bloque no se vea todavía. */
const LO_QUE_HACE: Readonly<Record<Estado['fase']['tipo'], string>> = {
  corre: 'ejecuta',
  apila: 'apila ↓',
  desapila: 'desapila ↑',
  encadena: 'encadena →',
};

/** La tira de papel de una calle. Lo que hay en ella se destapa según avanza el tiempo. */
function Tira({ calle: { bloques, aMedias } }: { readonly calle: Calle }) {
  return (
    <span className="crono-calle" aria-hidden>
      <span className="crono-tira">
        {aMedias.map((trecho) => (
          <i key={trecho.desde} className="crono-a-medias" style={enElTiempo(trecho)} />
        ))}
        {bloques.map((bloque) => (
          <i key={bloque.desde} className="crono-bloque" data-hace={bloque.hace} style={enElTiempo(bloque)}>
            {SENTIDO[bloque.hace]}
          </i>
        ))}
      </span>
    </span>
  );
}

/** Un banderín clavado en el instante en que se pide paso, o un aspa si esa petición se pierde. */
function Senal({ perdida, estilo }: { readonly perdida: boolean; readonly estilo?: Medidas }) {
  return (
    <svg
      className="crono-senal"
      data-perdida={perdida ? '' : undefined}
      viewBox="0 0 8 8"
      style={estilo}
      aria-hidden
    >
      <path d={perdida ? 'M1 1 7 7M7 1 1 7' : 'M1 8V1L7 3.5 1 6'} />
    </svg>
  );
}

/** Los instantes en que una fuente ha pedido paso, y lo que ha esperado cada vez. */
function Peticiones({
  peticiones,
  ahora,
}: {
  readonly peticiones: readonly Peticion[];
  readonly ahora: number;
}) {
  // Si pide varias veces en el mismo instante, se ven las que se pierden: la otra ya tiene su espera.
  const perdidas = new Map<number, number>();
  for (const { desde, perdida } of peticiones) {
    perdidas.set(desde, (perdidas.get(desde) ?? 0) + (perdida ? 1 : 0));
  }
  return (
    <span className="crono-calle" aria-hidden>
      <span className="crono-tira">
        {peticiones
          .filter(({ perdida }) => !perdida)
          .map(({ desde, entra }) => (
            <i key={desde} className="crono-espera" style={enElTiempo({ desde, hasta: entra ?? ahora })} />
          ))}
      </span>
      <span className="crono-senales">
        {[...perdidas].map(([desde, cuantas]) => {
          const estilo = enElTiempo({ desde, hasta: desde });
          return (
            <Fragment key={desde}>
              <Senal perdida={cuantas > 0} estilo={estilo} />
              {cuantas > 1 && (
                <i className="crono-veces" style={estilo}>
                  ×{cuantas}
                </i>
              )}
            </Fragment>
          );
        })}
      </span>
    </span>
  );
}

/** Una casilla del chip. Si cambia en este paso, cambia al final, cuando el tiempo llega. */
function Bit({ antes, ahora }: { readonly antes: boolean; readonly ahora: boolean }) {
  return (
    <span
      className="crono-bit"
      data-puesto={ahora ? '' : undefined}
      data-cambia={antes === ahora ? undefined : ahora ? 'enciende' : 'apaga'}
    >
      {ahora ? 1 : 0}
    </span>
  );
}

const espera = (estado: Estado | null, cual: number): boolean =>
  (estado?.fuentes[cual]?.pendienteDesde ?? null) !== null;

function FuenteDibujada({
  estado,
  anterior,
  pieza,
  cual,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & { readonly cual: number }) {
  const fuente = estado.fuentes[cual];
  return (
    <div className="crono-fila" {...pieza(`controlador/fuente-${cual}`)}>
      <span className="crono-rotulo">
        <b>{fuente?.nombre}</b>
        <span className="crono-segundo">
          prioridad {fuente?.prioridad}
          <Bit antes={espera(anterior ?? estado, cual)} ahora={espera(estado, cual)} />
        </span>
      </span>
      <span className="crono-pista">
        <Peticiones peticiones={fuente?.peticiones ?? []} ahora={estado.ahora} />
        <Tira calle={deLaFuente(estado, cual)} />
      </span>
    </div>
  );
}

function Pila({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const marcos = deQuienEsCadaMarco(estado);
  return (
    <div className="crono-pila" {...pieza('pila')}>
      <span className="crono-rotulo">
        <b>Pila</b>
        <span className="crono-segundo">
          <span data-valor>{8 * marcos.length}</span> palabras
        </span>
        <span className="crono-segundo">
          apilados <span>{estado.apilados}</span>
        </span>
      </span>
      <span className="crono-marcos">
        {marcos.map((de, lugar) => (
          <span key={lugar} className="crono-marco" {...pieza(`pila/marco-${lugar}`)}>
            <span>{de === null ? 'Programa' : estado.fuentes[de]?.nombre}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza }: Props) {
  const { ahora } = estado;
  const antes = anterior?.ahora ?? ahora;
  const programa = delPrograma(estado);
  const medidas: Medidas = { '--antes': antes, '--ahora': ahora, '--este-paso': paso };
  return (
    <div className="crono" style={medidas}>
      <div className="crono-nvic" {...pieza('controlador')}>
        <p className="crono-titulo">
          NVIC <span>pendiente</span>
        </p>
        {deMasAMenosUrgente(estado).map((cual) => (
          <FuenteDibujada key={cual} estado={estado} anterior={anterior} pieza={pieza} cual={cual} />
        ))}
      </div>
      <div className="crono-fila crono-puerta" {...pieza('mascara')}>
        <span className="crono-rotulo">
          <span className="crono-segundo">
            PRIMASK
            <Bit antes={cerradas(anterior ?? estado)} ahora={cerradas(estado)} />
          </span>
        </span>
        <span className="crono-pista">
          <Tira calle={{ bloques: programa.bloques.filter(({ hace }) => hace === 'cerrado'), aMedias: [] }} />
        </span>
      </div>
      <div className="crono-fila" {...pieza('programa')}>
        <span className="crono-rotulo">
          <b>Programa</b>
          <span className="crono-segundo">
            lleva <span data-valor>{estado.avance}</span>
          </span>
        </span>
        <span className="crono-pista">
          <Tira calle={programa} />
        </span>
      </div>
      <div className="crono-fila" {...pieza('procesador')}>
        <span className="crono-rotulo">
          <b>Procesador</b>
          <span className="crono-segundo">
            <span data-valor>{LO_QUE_HACE[estado.fase.tipo]}</span>
          </span>
        </span>
        <span className="crono-pista">
          <Tira calle={{ bloques: delProcesador(estado), aMedias: [] }} />
        </span>
      </div>
      <div className="crono-eje" aria-hidden>
        <span className="crono-pista">
          <span className="crono-calle">
            <span className="crono-numeros">
              {numerados(antes, ahora).map((numero) => (
                <i key={numero} style={enElTiempo({ desde: numero, hasta: numero })}>
                  {numero}
                </i>
              ))}
            </span>
          </span>
        </span>
      </div>
      <Pila estado={estado} pieza={pieza} />
      <ul className="crono-leyenda">
        <li>
          <i className="crono-bloque" data-hace="manejador" /> corre
        </li>
        <li>
          <i className="crono-espera" /> espera
        </li>
        <li>
          <i className="crono-a-medias" /> a medias
        </li>
        <li>
          <Senal perdida={false} /> pide paso
        </li>
        <li>
          <Senal perdida /> se pierde
        </li>
      </ul>
    </div>
  );
}

const PALABRAS = '8 palabras';
const marcoDeArriba = (estado: Estado): string => `pila/marco-${cuantosMarcos(estado) - 1}`;
const piezaDe = (fuente: number | null): string =>
  fuente === null ? 'programa' : `controlador/fuente-${fuente}`;

/** Las ocho palabras de lo que se interrumpe van a la pila, y al volver salen de ella. */
function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Ocurrido[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap(({ suceso }) => {
    if (suceso.tipo === 'apila')
      return [{ desde: piezaDe(suceso.deja?.fuente ?? null), hacia: marcoDeArriba(estado), que: PALABRAS }];
    return suceso.tipo === 'vuelve'
      ? [{ desde: marcoDeArriba(anterior), hacia: piezaDe(suceso.a?.fuente ?? null), que: PALABRAS }]
      : [];
  });
}

/** Cuándo cierra el programa las interrupciones si la escena no las cerraba. */
const CIERRA_EN = 5;

export default registrarVista(mesaDelCronograma, {
  Vista,
  viajes,
  acciones: ({ fuentes }) => fuentes.map((_, fuente) => ({ tipo: 'pedir', fuente })),
  ajustables: ['seccion', 'libre'],
  ajustes: [
    {
      clase: 'texto',
      id: 'fuentes',
      rotulo: 'Quién pide paso',
      ayuda: `Una fuente por renglón, hasta ${COMO_MUCHO}: nombre, prioridad, cuándo llega, cuánto dura y, si se repite, cada cuánto.`,
      renglones: COMO_MUCHO,
      leer: ({ fuentes }) => escribirFuentes(fuentes),
      poner: (configuracion, escrito) => {
        const fuentes = leerFuentes(escrito);
        return 'error' in fuentes ? fuentes : { ...configuracion, fuentes };
      },
    },
    {
      clase: 'numero',
      id: 'seccion',
      rotulo: 'Con las interrupciones cerradas',
      minimo: 0,
      maximo: 60,
      escribir: (dura) => (dura === 0 ? 'nunca' : `${dura} unidades`),
      leer: ({ seccion }) => seccion?.dura ?? 0,
      poner: (configuracion, dura) => ({
        ...configuracion,
        seccion: dura === 0 ? null : { desde: configuracion.seccion?.desde ?? CIERRA_EN, dura },
      }),
    },
    {
      clase: 'activar',
      id: 'ahorra',
      rotulo: 'Encadena',
      ayuda: 'Pasa de un manejador a otro sin sacar las ocho palabras de la pila.',
      leer: ({ ahorra }) => ahorra,
      poner: (configuracion, ahorra) => ({ ...configuracion, ahorra }),
    },
  ],
});
