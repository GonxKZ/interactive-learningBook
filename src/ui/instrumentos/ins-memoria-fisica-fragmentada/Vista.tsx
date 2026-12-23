/**
 * La memoria física como una caja de imprenta: cada bloque es una bandeja con dieciséis huecos, y cada página, una
 * pieza que encaja en cualquiera. Una página enorme es una sola hoja que tapa la bandeja entera.
 */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { mesaDeLaMemoriaFragmentada } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/instrumento.ts';
import { MARCOS_POR_BLOQUE } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type { Ocupante } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type {
  Accion,
  Configuracion,
  Politica,
  Region,
  Suceso,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { alTocar, comoEsta, idDeOcupante, letraDe, loQueSeMoveria, sitioDelMarco } from './bandejas.ts';
import type { ComoEsta } from './bandejas.ts';

type Props = PropsDeVista<typeof mesaDeLaMemoriaFragmentada>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
type Mano = Extract<Accion, { tipo: 'colocar' }>['que'];

const PAGINAS = Array.from({ length: MARCOS_POR_BLOQUE }, (_, pagina) => pagina);
const { describir } = mesaDeLaMemoriaFragmentada.motor;

const enSuHueco = (marco: number): Medidas => {
  const { bloque, columna, fila } = sitioDelMarco(marco);
  return { '--bloque': bloque, '--columna': columna, '--fila': fila };
};

// — La memoria ————————————————————————————————————————————————————————————————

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
  return `${libres} ${libres === 1 ? 'libre' : 'libres'}, ${enteros} ${enteros === 1 ? 'bloque entero' : 'bloques enteros'}`;
}

/** Lo que cuesta el proceso: los marcos que ocupa, los que ha usado de verdad y los fallos que lleva. */
function loQueTiene({ marcos, regiones, fallos }: Props['estado']): string {
  const suyos = marcos.filter((ocupante) => ocupante?.de === 'tuya').length;
  const usados = regiones.reduce((suma, { tocadas }) => suma + tocadas.length, 0);
  return `${suyos} ${suyos === 1 ? 'marco' : 'marcos'}, usa ${usados}, ${fallos} ${fallos === 1 ? 'fallo' : 'fallos'}`;
}

/** Para quién está la bandeja, si es de alguien. */
function rotuloDe(regiones: readonly Region[], bloque: number): string {
  const region = regiones.findIndex((una) => una.bloque === bloque);
  const forma = regiones[region]?.forma;
  if (forma === 'enorme') return `una enorme, ${letraDe(region)}`;
  return forma === 'reservada' ? `para ${letraDe(region)}` : '';
}

function Bandeja({
  bloque,
  estado,
  pieza,
  alPoner,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly bloque: number;
  /** Con una pieza en la mano, tocar un hueco la deja en él. */
  readonly alPoner: ((marco: number) => void) | null;
}) {
  const primero = bloque * MARCOS_POR_BLOQUE;
  const suyos = estado.marcos.slice(primero, primero + MARCOS_POR_BLOQUE);
  const forma = estado.regiones.find((region) => region.bloque === bloque)?.forma;
  const medidas: Medidas = { '--bloque': bloque };
  return (
    <div
      className="fragmentos__bandeja"
      data-entera={suyos.every((ocupante) => ocupante === null) && forma === undefined ? '' : undefined}
      data-forma={forma}
      style={medidas}
      {...pieza(`bloque-${bloque}`)}
    >
      <small>
        {bloque} <i>{rotuloDe(estado.regiones, bloque)}</i>
      </small>
      {suyos.map((_, lugar) => (
        <span
          key={lugar}
          className="fragmentos__marco"
          style={enSuHueco(primero + lugar)}
          onClick={
            alPoner === null
              ? undefined
              : () => {
                  alPoner(primero + lugar);
                }
          }
          {...pieza(`marco-${primero + lugar}`)}
        />
      ))}
    </div>
  );
}

/** Lo que se ve de una página: de quién es y si se puede mover. */
function Pieza({
  ocupante,
  marco,
  estado,
  pieza,
  alPoner,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly ocupante: Ocupante;
  readonly marco: number;
  readonly alPoner: ((marco: number) => void) | null;
}) {
  const region = ocupante.de === 'tuya' ? estado.regiones[ocupante.region] : undefined;
  return (
    <span
      className="fragmentos__pieza"
      data-de={ocupante.de}
      data-forma={region?.forma}
      data-esta={
        ocupante.de === 'tuya' && region !== undefined ? comoEsta(region, ocupante.pagina) : undefined
      }
      style={enSuHueco(marco)}
      onClick={
        alPoner === null
          ? undefined
          : () => {
              alPoner(marco);
            }
      }
      {...pieza(idDeOcupante(ocupante))}
    >
      {ocupante.de === 'tuya' && (
        <b>
          {letraDe(ocupante.region)}
          {ocupante.pagina}
        </b>
      )}
      {ocupante.de === 'sistema' && (
        // Clavada: un clavo visto desde arriba.
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="4.6" />
          <path d="M5 8.4 11 7.6" />
        </svg>
      )}
    </span>
  );
}

/** Las dos búsquedas: una mano coge por abajo y la otra ya tiene elegido el hueco. */
function Busquedas({ estado }: Pick<Props, 'estado'>) {
  const va = loQueSeMoveria(estado);
  if (va === null) return null;
  return (
    <>
      <span className="fragmentos__busca" data-que="pagina" style={enSuHueco(va.de)} aria-hidden="true" />
      <span className="fragmentos__busca" data-que="hueco" style={enSuHueco(va.a)} aria-hidden="true" />
    </>
  );
}

function Memoria({
  estado,
  pieza,
  escena,
  alPoner,
}: Pick<Props, 'estado' | 'pieza' | 'escena'> & { readonly alPoner: ((marco: number) => void) | null }) {
  const { marcos, pendientes, copias } = estado;
  const bloques = marcos.length / MARCOS_POR_BLOQUE;
  const compacta = pendientes.some(({ tipo }) => tipo === 'mover') || escena === 'libre';
  return (
    <div className="fragmentos__memoria" {...pieza('memoria')}>
      <p>
        <b data-valor>{loQueQueda(estado)}</b>
        {copias > 0 && <span>{`${copias} ${copias === 1 ? 'copiada' : 'copiadas'}`}</span>}
      </p>
      <div className="fragmentos__caja">
        {Array.from({ length: bloques }, (_, bloque) => (
          <Bandeja key={bloque} bloque={bloque} estado={estado} pieza={pieza} alPoner={alPoner} />
        ))}
        {marcos.map(
          (ocupante, marco) =>
            ocupante !== null && (
              // La misma página sigue siendo la misma aunque cambie de marco: por eso se la ve ir de uno a otro.
              <Pieza
                key={idDeOcupante(ocupante)}
                ocupante={ocupante}
                marco={marco}
                estado={estado}
                pieza={pieza}
                alPoner={alPoner}
              />
            ),
        )}
        {compacta && <Busquedas estado={estado} />}
      </div>
    </div>
  );
}

// — El proceso ————————————————————————————————————————————————————————————————

const COMO: Readonly<Record<ComoEsta, string>> = {
  usada: 'escrita',
  'sin-usar': 'traída sin pedirla',
  'sin-marco': 'sin marco',
};

function UnaRegion({
  region,
  lugar,
  estado,
  pieza,
  relacion,
  actuar,
  medio,
}: Pick<Props, 'estado' | 'pieza' | 'relacion' | 'actuar' | 'medio'> & {
  readonly region: Region;
  readonly lugar: number;
}) {
  const letra = letraDe(lugar);
  return (
    <div className="fragmentos__region" data-forma={region.forma}>
      <p {...pieza(`region-${lugar}`)}>
        Región {letra}
        {region.bloque !== null && (
          <svg viewBox="0 0 16 12" aria-hidden="true">
            <path
              d="M1 6.4C5 5.6 9 6.3 14 6M10.4 2.6C11.6 4.2 12.8 5.2 14.4 6 12.8 6.8 11.6 7.8 10.6 9.4"
              {...relacion(`region-${lugar}`, `bloque-${region.bloque}`)}
            />
          </svg>
        )}
      </p>
      <div className="fragmentos__hoja">
        {PAGINAS.map((pagina) => {
          const esta = comoEsta(region, pagina);
          const accion = alTocar(lugar, pagina, esta);
          return medio === 'papel' ? (
            <span key={pagina} data-esta={esta}>
              {pagina}
            </span>
          ) : (
            <button
              key={pagina}
              type="button"
              data-esta={esta}
              disabled={actuar === null}
              aria-label={`${describir(accion, estado)}. Ahora está ${COMO[esta]}.`}
              onClick={() => {
                actuar?.(accion);
              }}
            >
              {pagina}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Proceso({ estado, pieza, relacion, actuar, escena, medio }: Props) {
  const sueltas = estado.regiones.findIndex(({ forma }) => forma === 'pequenas');
  return (
    <div className="fragmentos__proceso" {...pieza('proceso')}>
      <p>
        <span>El proceso:</span> <b data-valor>{loQueTiene(estado)}</b>
        {escena === 'libre' && actuar !== null && sueltas !== -1 && (
          <button
            type="button"
            className="toque"
            onClick={() => {
              actuar({ tipo: 'juntar', region: sueltas });
            }}
          >
            junta la {letraDe(sueltas)}
          </button>
        )}
      </p>
      <div className="fragmentos__regiones">
        {estado.regiones.map((region, lugar) => (
          <UnaRegion
            key={lugar}
            region={region}
            lugar={lugar}
            estado={estado}
            pieza={pieza}
            relacion={relacion}
            actuar={actuar}
            medio={medio}
          />
        ))}
      </div>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————

const EN_LA_MANO: Readonly<Record<Mano, string>> = {
  otro: 'una de otro proceso',
  sistema: 'una del sistema',
  nada: 'quitar',
};
const esMano = (valor: string): valor is Mano => valor in EN_LA_MANO;

/** En la escena libre, el lector llena los huecos a mano: elige qué pone y toca dónde. */
function Cajetin({
  mano,
  elegir,
}: {
  readonly mano: Mano | null;
  readonly elegir: (mano: Mano | null) => void;
}) {
  return (
    <p className="fragmentos__cajetin">
      Pon en un hueco:
      {Object.entries(EN_LA_MANO).map(([valor, rotulo]) => (
        <button
          key={valor}
          type="button"
          className="toque"
          aria-pressed={mano === valor}
          onClick={() => {
            elegir(esMano(valor) && valor !== mano ? valor : null);
          }}
        >
          {rotulo}
        </button>
      ))}
    </p>
  );
}

function Vista(props: Props) {
  const { estado, pieza, escena, actuar, medio } = props;
  const [mano, ponerMano] = useState<Mano | null>(null);
  const conMano = escena === 'libre' && actuar !== null;
  const alPoner =
    conMano && mano !== null
      ? (marco: number): void => {
          actuar({ tipo: 'colocar', marco, que: mano });
        }
      : null;
  return (
    <div
      className="fragmentos banco__desliza"
      data-bloques={estado.marcos.length / MARCOS_POR_BLOQUE}
      data-regiones={estado.regiones.length}
      data-mano={mano ?? undefined}
      data-medio={medio}
    >
      <Memoria estado={estado} pieza={pieza} escena={escena} alPoner={alPoner} />
      {escena === 'libre' && medio === 'pantalla' && <Cajetin mano={mano} elegir={ponerMano} />}
      <Proceso {...props} />
    </div>
  );
}

const POLITICAS = {
  pequenas: 'Siempre páginas pequeñas',
  'enorme-al-tocar': 'La enorme en el primer toque',
  reservar: 'Reservar y promover',
} as const satisfies Readonly<Record<Politica, string>>;
const esPolitica = (valor: string): valor is Politica => valor in POLITICAS;
const MOVER: Accion = { tipo: 'mover' };
const CERRAR: Accion = { tipo: 'cerrar-otro' };

/** Una página va a su marco, o un bloque entero pasa a ser de la región. */
function viajesDe(suceso: Suceso): readonly Viaje[] {
  if (suceso.tipo === 'pagina-pequena' || suceso.tipo === 'en-su-sitio') {
    const { region, marco, pagina } = suceso;
    return [{ desde: `region-${region}`, hacia: `marco-${marco}`, que: `página ${pagina}` }];
  }
  if (suceso.tipo === 'pagina-enorme' || suceso.tipo === 'reserva') {
    const { bloque, region, tipo } = suceso;
    const que = tipo === 'reserva' ? 'guardado' : `${MARCOS_POR_BLOQUE} marcos`;
    return [{ desde: `bloque-${bloque}`, hacia: `region-${region}`, que }];
  }
  return [];
}

export default registrarVista(mesaDeLaMemoriaFragmentada, {
  Vista,
  viajes: ({ sucesos }) => sucesos.flatMap(viajesDe),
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
  acciones: (estado) => [
    ...(loQueSeMoveria(estado) === null ? [] : [MOVER]),
    ...(estado.marcos.some((ocupante) => ocupante?.de === 'otro') ? [CERRAR] : []),
  ],
});
