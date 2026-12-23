import type { CSSProperties } from 'react';
import type { Manera } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import { particulasDe } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import { mesaDeLasManeras } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { ACABA, ALTO_DE_CASILLA, ALTO_DE_LUGAR, ANCHO_DE_CASILLA, POR_FILA, dibujar } from './geometria.ts';
import { useALaVista } from '../comun/a-la-vista.ts';
import type { Flecha, LugarDibujado, Tarjeta, TrozoDibujado } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeLasManeras>;
type ConPieza = Pick<Props, 'pieza'>;

const conNumeros = (
  numeros: Readonly<Record<`--${string}`, number>>,
): CSSProperties & Readonly<Record<`--${string}`, number>> => numeros;

const NOMBRES: Readonly<Record<Manera, string>> = {
  direccion: 'dirección',
  puntero: 'puntero',
  referencia: 'referencia',
  indice: 'índice',
  handle: 'handle',
};

function TarjetaDibujada({
  tarjeta: { id, manera, x, guarda, hallazgo },
  pieza,
}: { readonly tarjeta: Tarjeta } & ConPieza) {
  return (
    <span
      className="maneras-tarjeta"
      data-bien={hallazgo.clase === 'bien' ? '' : undefined}
      style={conNumeros({ '--x': x })}
      {...pieza(id)}
    >
      <span>{NOMBRES[manera]}</span>
      <code>{guarda}</code>
      <span className="maneras-acaba">{ACABA[hallazgo.clase](hallazgo.letra ?? '')}</span>
    </span>
  );
}

const DE_QUIEN = { caja: 'de la caja', otra: 'de otra parte', libre: 'liberado' } as const;

function TrozoEnSuSitio({
  trozo: { id, numero, direccion, duena, y, alto, casillas },
  pieza,
}: { readonly trozo: TrozoDibujado } & ConPieza) {
  return (
    <div
      className="maneras-trozo"
      data-duena={duena ?? 'libre'}
      data-ahora={duena === 'caja' ? '' : undefined}
      style={conNumeros({ '--y': y, '--alto': alto })}
      {...pieza(id)}
    >
      <span className="maneras-letrero">
        trozo {numero} · <code>{direccion}</code> · {DE_QUIEN[duena ?? 'libre']}
      </span>
      {casillas.map((casilla) => (
        <span
          key={casilla.id}
          className="maneras-casilla"
          style={conNumeros({
            '--x': (casilla.x * 100) / (POR_FILA * ANCHO_DE_CASILLA),
            '--y': casilla.y - y,
          })}
          {...pieza(casilla.id)}
        >
          {casilla.particula === null ? (
            <span className="maneras-resto">{casilla.letra ?? ''}</span>
          ) : (
            <b className="maneras-particula" data-letra={casilla.letra} {...pieza(casilla.particula)}>
              {casilla.letra}
            </b>
          )}
        </span>
      ))}
    </div>
  );
}

function LugarEnLaTabla({
  lugar: { id, cual, posicion, generacion, x, y },
  arriba,
  pieza,
}: { readonly lugar: LugarDibujado; readonly arriba: number } & ConPieza) {
  return (
    <span
      className="maneras-lugar"
      data-libre={posicion === null ? '' : undefined}
      style={conNumeros({ '--x': x, '--y': y - arriba })}
      {...pieza(id)}
    >
      <small>{cual}</small>
      <span>
        <b>{posicion ?? '–'}</b> <i>g{generacion}</i>
      </span>
    </span>
  );
}

function FlechaDibujada({
  flecha: { desde, hacia, trazo, bien },
  relacion,
}: { readonly flecha: Flecha } & Pick<Props, 'relacion'>) {
  return (
    <path
      className="maneras-flecha"
      data-bien={bien ? '' : undefined}
      d={trazo}
      {...relacion(desde, hacia)}
    />
  );
}

function Vista({ estado: { mundo }, paso, pieza, relacion }: Props) {
  const trozo = useALaVista<HTMLDivElement>('[data-ahora]', paso);
  const { tarjetas, trozos, tabla, flechas, alto } = dibujar(mundo);
  return (
    <div ref={trozo} className="maneras banco__desliza">
      <div
        className="maneras-hoja"
        style={conNumeros({
          '--alto-de-la-hoja': alto,
          '--casilla': ANCHO_DE_CASILLA,
          '--alto-de-casilla': ALTO_DE_CASILLA,
          '--alto-de-lugar': ALTO_DE_LUGAR,
        })}
      >
        {/* Las flechas pasan por detrás de los trozos: solo se cruzan con el que ya no sirve. */}
        <svg
          className="maneras-flechas"
          viewBox={`0 0 100 ${String(alto)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {flechas.map((flecha) => (
            <FlechaDibujada key={`${flecha.desde} ${flecha.hacia}`} flecha={flecha} relacion={relacion} />
          ))}
        </svg>
        {tarjetas.map((tarjeta) => (
          <TarjetaDibujada key={tarjeta.id} tarjeta={tarjeta} pieza={pieza} />
        ))}
        {trozos.map((trozo) => (
          <TrozoEnSuSitio key={trozo.id} trozo={trozo} pieza={pieza} />
        ))}
        <div
          className="maneras-tabla"
          style={conNumeros({ '--y': tabla.y, '--alto': alto - tabla.y })}
          {...pieza('tabla')}
        >
          <span className="maneras-letrero">la tabla: en qué casilla está, y su generación</span>
          {tabla.lugares.map((lugar) => (
            <LugarEnLaTabla key={lugar.id} lugar={lugar} arriba={tabla.y} pieza={pieza} />
          ))}
        </div>
        {flechas.map(({ desde, hacia, punta: { x, y }, bien }) => (
          <span
            key={`${desde} ${hacia}`}
            className="maneras-punta"
            data-bien={bien ? '' : undefined}
            style={conNumeros({ '--x': x, '--y': y })}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLasManeras, {
  Vista,
  viajes: ({ sucesos, estado: { mundo } }) =>
    sucesos.flatMap((suceso): readonly Viaje[] => {
      if (suceso.tipo !== 'crece') return [];
      const [viejo, nuevo] = suceso.bloques;
      return particulasDe(mundo)
        .slice(0, suceso.de)
        .flatMap((letra, posicion) =>
          letra === null
            ? []
            : [
                {
                  desde: `bloque/${String(viejo)}/${String(posicion)}`,
                  hacia: `bloque/${String(nuevo)}/${String(posicion)}`,
                  que: letra,
                },
              ],
        );
    }),
  acciones: ({ mundo }): readonly Accion[] => [
    { tipo: 'anadir' },
    ...particulasDe(mundo).flatMap((letra, posicion): readonly Accion[] =>
      letra === null || (posicion > 0 && letra !== 'c' && posicion < mundo.cuantas - 1)
        ? []
        : [{ tipo: 'quitar', posicion }],
    ),
    { tipo: 'ordenar' },
    { tipo: 'pedir-otra' },
  ],
});
