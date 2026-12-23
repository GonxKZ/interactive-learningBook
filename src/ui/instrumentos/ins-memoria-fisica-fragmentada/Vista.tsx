/**
 * La memoria física como una cajonera: cada bloque es un cajón con dieciséis huecos, y cada página, una ficha que
 * encaja en cualquiera. Una página enorme es una sola hoja que tapa el cajón entero. Debajo están las regiones del
 * proceso, con la misma cuadrícula, así que cada página reservada cae en su columna.
 */
import { useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { mesaDeLaMemoriaFragmentada } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/instrumento.ts';
import { MARCOS_POR_BLOQUE } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type { Ocupante } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type {
  Accion,
  Configuracion,
  Politica,
  Region,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import {
  apuntadaEn,
  comoEsta,
  dondeEsta,
  idDeOcupante,
  letraDe,
  loQueSeMoveria,
  viajesDe,
} from './cajones.ts';
import type { Apuntada } from './cajones.ts';

type Props = PropsDeVista<typeof mesaDeLaMemoriaFragmentada>;
type Mano = Extract<Accion, { tipo: 'colocar' }>['que'];
/** Con una ficha en la mano, tocar un marco la deja en él. */
type AlPoner = ((marco: number, evento: MouseEvent) => void) | undefined;
type Medidas = CSSProperties & Readonly<Record<'--cajones' | '--regiones', number>>;

const PAGINAS = Array.from({ length: MARCOS_POR_BLOQUE }, (_, pagina) => pagina);

// — La memoria ————————————————————————————————————————————————————————————————

const cuantos = (numero: number, uno: string, varios: string): string =>
  `${numero} ${numero === 1 ? uno : varios}`;

/** Lo que queda libre, contado de las dos maneras: por marcos y por bloques en los que cabe una página enorme. */
function loQueQueda({ marcos, regiones }: Props['estado']): string {
  const libres = marcos.filter((ocupante) => ocupante === null).length;
  const enteros = Array.from({ length: marcos.length / MARCOS_POR_BLOQUE }, (_, bloque) => bloque).filter(
    (bloque) =>
      regiones.every((region) => region.bloque !== bloque) &&
      marcos
        .slice(bloque * MARCOS_POR_BLOQUE, (bloque + 1) * MARCOS_POR_BLOQUE)
        .every((ocupante) => ocupante === null),
  ).length;
  return `${cuantos(libres, 'libre', 'libres')}, ${cuantos(enteros, 'bloque entero', 'bloques enteros')}`;
}

/** Lo que cuesta el proceso: los marcos que ocupa, los que ha usado de verdad y los fallos que lleva. */
function loQueTiene({ marcos, regiones, fallos }: Props['estado']): string {
  const suyos = marcos.filter((ocupante) => ocupante?.de === 'tuya').length;
  const usados = regiones.reduce((suma, { tocadas }) => suma + tocadas.length, 0);
  return `${cuantos(suyos, 'marco', 'marcos')}, usa ${usados}, ${cuantos(fallos, 'fallo', 'fallos')}`;
}

/** Clavada: un clavo visto desde arriba. */
const Clavo = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="4.6" />
    <path d="M5 8.4 11 7.6" />
  </svg>
);

function Ficha({
  ocupante,
  regiones,
  pieza,
}: Pick<Props, 'pieza'> & { readonly ocupante: Ocupante; readonly regiones: readonly Region[] }) {
  const region = ocupante.de === 'tuya' ? regiones[ocupante.region] : undefined;
  return (
    <span
      className="marcos__ficha"
      data-de={ocupante.de}
      data-esta={
        ocupante.de === 'tuya' && region !== undefined ? comoEsta(region, ocupante.pagina) : undefined
      }
      {...pieza(idDeOcupante(ocupante))}
    >
      {ocupante.de === 'tuya' && (
        <b>
          {letraDe(ocupante.region)}
          {ocupante.pagina}
        </b>
      )}
      {ocupante.de === 'sistema' && <Clavo />}
    </span>
  );
}

function Cajon({
  bloque,
  estado: { marcos, regiones },
  va,
  pieza,
  alPoner,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly bloque: number;
  /** De dónde a dónde iría la siguiente copia de la compactación. */
  readonly va: ReturnType<typeof loQueSeMoveria>;
  readonly alPoner: AlPoner;
}) {
  const primero = bloque * MARCOS_POR_BLOQUE;
  const suyos = marcos.slice(primero, primero + MARCOS_POR_BLOQUE);
  const dueno = regiones.findIndex((region) => region.bloque === bloque);
  const forma = regiones[dueno]?.forma;
  const entero = forma === undefined && suyos.every((ocupante) => ocupante === null);
  return (
    <div
      className="marcos__cajon"
      data-forma={forma}
      data-entero={entero ? '' : undefined}
      {...pieza(`bloque-${bloque}`)}
    >
      <span className="marcos__numero">
        {bloque}
        {forma !== undefined && <i>{letraDe(dueno)}</i>}
      </span>
      <span className="marcos__huecos">
        {suyos.map((ocupante, lugar) => {
          const marco = primero + lugar;
          const busca = va?.de === marco ? 'pagina' : va?.a === marco ? 'hueco' : undefined;
          return (
            <span
              key={marco}
              className="marcos__marco"
              data-busca={busca}
              onClick={
                alPoner === undefined
                  ? undefined
                  : (evento) => {
                      alPoner(marco, evento);
                    }
              }
              {...pieza(`marco-${marco}`)}
            >
              {ocupante !== null && <Ficha ocupante={ocupante} regiones={regiones} pieza={pieza} />}
            </span>
          );
        })}
      </span>
    </div>
  );
}

function Memoria({
  estado,
  configuracion,
  pieza,
  escena,
  alPoner,
}: Pick<Props, 'estado' | 'configuracion' | 'pieza' | 'escena'> & { readonly alPoner: AlPoner }) {
  const { marcos, pendientes, copias } = estado;
  const compacta = escena === 'libre' || pendientes.some(({ tipo }) => tipo === 'mover');
  const va = compacta ? loQueSeMoveria(estado) : null;
  return (
    <div className="marcos__memoria" {...pieza('memoria')}>
      <div className="marcos__cabeza">
        <p
          className="marcos__cuenta"
          data-con-copias={configuracion.guion.some(({ tipo }) => tipo === 'mover') ? '' : undefined}
        >
          <b data-valor>{loQueQueda(estado)}</b>
          {copias > 0 && <span>{cuantos(copias, 'copia', 'copias')}</span>}
        </p>
        {configuracion.memoria.includes('f') && (
          <p className="marcos__clave">
            <span data-de="otro">
              <i /> se mueve
            </span>
            <span data-de="sistema">
              <i>
                <Clavo />
              </i>{' '}
              no se mueve
            </span>
          </p>
        )}
        {escena === 'compactar' && (
          <p className="marcos__clave">
            <span data-busca="pagina">
              <i /> la que se lleva
            </span>
            <span data-busca="hueco">
              <i /> adonde va
            </span>
          </p>
        )}
      </div>
      <div className="marcos__cajones banco__desliza">
        {Array.from({ length: marcos.length / MARCOS_POR_BLOQUE }, (_, bloque) => (
          <Cajon key={bloque} bloque={bloque} estado={estado} va={va} pieza={pieza} alPoner={alPoner} />
        ))}
      </div>
    </div>
  );
}

// — El proceso ————————————————————————————————————————————————————————————————

function UnaRegion({
  region,
  lugar,
  apuntada,
  pieza,
  relacion,
}: Pick<Props, 'pieza' | 'relacion'> & {
  readonly region: Region;
  readonly lugar: number;
  readonly apuntada: Apuntada | null;
}) {
  const { donde, como } = dondeEsta(region);
  return (
    <div className="marcos__region" data-forma={region.forma} {...pieza(`region-${lugar}`)}>
      <i>{letraDe(lugar)}</i>
      <span className="marcos__donde">
        {region.bloque !== null && (
          <svg viewBox="0 0 16 12" aria-hidden="true">
            <path
              d="M1 6.4C5 5.6 9 6.3 14 6M10.4 2.6C11.6 4.2 12.8 5.2 14.4 6 12.8 6.8 11.6 7.8 10.6 9.4"
              {...relacion(`region-${lugar}`, `bloque-${region.bloque}`)}
            />
          </svg>
        )}
        <span>
          <span data-valor>{donde}</span>
          {como !== null && <i>, {como}</i>}
        </span>
      </span>
      <span className="marcos__hoja">
        {PAGINAS.map((pagina) => (
          <span
            key={pagina}
            data-esta={comoEsta(region, pagina)}
            data-apuntada={apuntada?.region === lugar && apuntada.pagina === pagina ? '' : undefined}
          >
            <span>{pagina}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

function Proceso({
  estado,
  pieza,
  relacion,
  apuntada,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'> & { readonly apuntada: Apuntada | null }) {
  return (
    <div className="marcos__proceso" {...pieza('proceso')}>
      <p>
        <b data-valor>{loQueTiene(estado)}</b>
      </p>
      {estado.regiones.map((region, lugar) => (
        <UnaRegion
          key={lugar}
          region={region}
          lugar={lugar}
          apuntada={apuntada}
          pieza={pieza}
          relacion={relacion}
        />
      ))}
    </div>
  );
}

// — Lo que se puede pedir en la escena libre ——————————————————————————————————————

const EN_LA_MANO: Readonly<Record<Mano, string>> = {
  otro: 'pon de otro',
  sistema: 'pon del sistema',
  nada: 'vacía',
};
const esMano = (valor: string): valor is Mano => valor in EN_LA_MANO;

/** Las flechas mueven la tira, y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLInputElement>): void => {
  if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
};

function Mandos({
  estado: { regiones },
  actuar,
  apuntada,
  mano,
  alApuntar,
  alCoger,
}: Pick<Props, 'estado' | 'actuar'> & {
  readonly apuntada: Apuntada;
  readonly mano: Mano | null;
  readonly alApuntar: (lugar: number) => void;
  readonly alCoger: (mano: Mano | null) => void;
}) {
  const { region, pagina, accion, rotulo } = apuntada;
  return (
    <div className="marcos__mandos">
      <div className="marcos__escribir">
        <input
          type="range"
          min={0}
          max={regiones.length * MARCOS_POR_BLOQUE - 1}
          value={region * MARCOS_POR_BLOQUE + pagina}
          disabled={actuar === null}
          aria-label="Qué página del proceso"
          aria-valuetext={`página ${pagina} de la región ${letraDe(region)}`}
          onKeyDown={conSusFlechas}
          onChange={(evento) => {
            alApuntar(evento.target.valueAsNumber);
          }}
        />
        <button
          type="button"
          className="toque"
          disabled={actuar === null}
          onClick={() => {
            actuar?.(accion);
          }}
        >
          {rotulo}
        </button>
      </div>
      <div className="marcos__poner" role="group" aria-label="Al tocar un marco">
        <span>al tocar un marco</span>
        {Object.entries(EN_LA_MANO).map(([valor, nombre]) => (
          <button
            key={valor}
            type="button"
            disabled={actuar === null}
            aria-pressed={mano === valor}
            onClick={() => {
              alCoger(esMano(valor) && valor !== mano ? valor : null);
            }}
          >
            {nombre}
          </button>
        ))}
      </div>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, escena, actuar, medio } = props;
  const [mano, coger] = useState<Mano | null>(null);
  const [lugar, apuntar] = useState(0);
  const apuntada = escena === 'libre' && medio === 'pantalla' ? apuntadaEn(estado, lugar) : null;
  const alPoner: AlPoner =
    apuntada === null || actuar === null || mano === null
      ? undefined
      : (marco, evento) => {
          // Aquí tocar el marco es poner la ficha, y no preguntar por él.
          evento.preventDefault();
          actuar({ tipo: 'colocar', marco, que: mano });
        };
  const medidas: Medidas = {
    '--cajones': estado.marcos.length / MARCOS_POR_BLOQUE,
    '--regiones': estado.regiones.length,
  };
  return (
    <div
      className="marcos"
      style={medidas}
      data-con-mandos={apuntada === null ? undefined : ''}
      data-con-mano={alPoner === undefined ? undefined : ''}
      data-en-papel={medio === 'papel' ? '' : undefined}
    >
      <Memoria {...props} alPoner={alPoner} />
      <div className="marcos__lado">
        <Proceso {...props} apuntada={apuntada} />
        {apuntada !== null && (
          <Mandos
            estado={estado}
            actuar={actuar}
            apuntada={apuntada}
            mano={mano}
            alApuntar={apuntar}
            alCoger={coger}
          />
        )}
      </div>
    </div>
  );
}

const POLITICAS = {
  pequenas: 'Siempre páginas pequeñas',
  'enorme-al-tocar': 'La enorme en el primer toque',
  reservar: 'Reservar y promover',
} as const satisfies Readonly<Record<Politica, string>>;
const esPolitica = (valor: string): valor is Politica => valor in POLITICAS;

export default registrarVista(mesaDeLaMemoriaFragmentada, {
  Vista,
  viajes: ({ sucesos }) => viajesDe(sucesos),
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'politica',
      rotulo: 'En cada fallo, el sistema da',
      opciones: Object.entries(POLITICAS).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ politica }) => politica,
      poner: (configuracion, valor): Configuracion =>
        esPolitica(valor) ? { ...configuracion, politica: valor } : configuracion,
    },
    {
      clase: 'activar',
      id: 'compacta',
      rotulo: 'Si no hay un bloque entero, compacta',
      disponible: ({ politica }) => politica !== 'pequenas',
      leer: ({ compacta }) => compacta,
      poner: (configuracion, compacta): Configuracion => ({ ...configuracion, compacta }),
    },
  ],
  acciones: (estado) => {
    const sueltas = estado.regiones.findIndex(({ forma }) => forma === 'pequenas');
    const pedibles: readonly Accion[] = [
      { tipo: 'mover' },
      { tipo: 'cerrar-otro' },
      { tipo: 'juntar', region: sueltas },
    ];
    // Se ofrece lo que ahora cambiaría algo.
    return pedibles.filter((accion) =>
      mesaDeLaMemoriaFragmentada.motor
        .reducir(estado, accion)
        .sucesos.some(({ piezas }) => piezas.length > 0),
    );
  },
});
