/**
 * La mesa de puertas, vista desde arriba. A la izquierda, las palancas; en medio, el circuito entre los dos carriles
 * de la pila; a la derecha, lo que sale; y al lado, la tabla. Una puerta de cartulina se abre al tocarla, y debajo
 * están sus transistores, que son los mismos que están decidiendo lo que sale.
 */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import { cajonDe } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import { mesaDePuertas } from '#dominio/instrumentos/ins-mesa-de-puertas/instrumento.ts';
import { examinar } from '#dominio/instrumentos/ins-mesa-de-puertas/piezas.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { componer, PISTA } from './geometria.ts';
import type { Opciones, Plano } from './geometria.ts';
import { Hilos } from './Hilos.tsx';
import type { Tocable } from './Hilos.tsx';
import { bitEn, conRuta, mirar, nodoEn, tableroDe } from './mirada.ts';
import type { Mirada } from './mirada.ts';
import { Palanca } from './Palanca.tsx';
import { Piezas } from './Piezas.tsx';
import { hayTabla, Tabla } from './Tabla.tsx';

type Props = PropsDeVista<typeof mesaDePuertas>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

/** Lo que se tarda en ver un paso antes de que llegue el siguiente. */
const ENTRE_PASOS = 750;

const planos = new WeakMap<Tablero, Map<string, Plano>>();

/** Tender los cables cuesta, y un tablero no cambia mientras no se construya nada en él. */
function planoDe(tablero: Tablero, estado: Estado, opciones: Opciones): Plano {
  const clave = JSON.stringify(opciones);
  const suyos = planos.get(tablero) ?? new Map<string, Plano>();
  planos.set(tablero, suyos);
  const guardado = suyos.get(clave);
  if (guardado !== undefined) return guardado;
  const plano = componer(tablero, cajonDe(estado.cajas), opciones);
  suyos.set(clave, plano);
  return plano;
}

/** Las casillas que se van a usar en una escena que construye, para que nada se mueva mientras se monta. */
function casillasDe({ tablero, guion }: Configuracion): Pick<Opciones, 'columnas' | 'filas'> {
  if (guion.length === 0) return {};
  const casillas = [
    ...tablero.piezas.map(({ en }) => en),
    ...guion.flatMap((accion) => (accion.tipo === 'coloca' || accion.tipo === 'mueve' ? [accion.en] : [])),
  ];
  const de = (eje: 0 | 1): readonly number[] =>
    [...new Set(casillas.map((casilla) => casilla[eje]))].sort((a, b) => a - b);
  return { columnas: de(0), filas: de(1) };
}

/** Lo ancho que es el dibujo en el teléfono más estrecho. Ahí ninguna letra puede bajar de 9 px. */
const EN_ESTRECHO = 262;
/** Lo que una caja abierta deja libre a su izquierda, para que se puedan seguir moviendo las palancas. */
const SITIO_DE_PALANCAS = 48;

const medidasDe = ({ ancho, alto }: Plano, estrecho = EN_ESTRECHO): Medidas => ({
  '--ancho': ancho * PISTA,
  '--alto': alto * PISTA,
  '--letra': Math.min(17, Math.max(13, (9.2 * ancho * PISTA) / estrecho)),
});

interface PropsDeDentro {
  readonly mirada: Mirada;
  readonly anterior: Estado | null;
  readonly ruta: string;
  readonly pieza: Tocable;
  readonly alCerrar: () => void;
}

/** Lo que hay debajo de la tapa de una puerta. */
function Dentro({ mirada, anterior, ruta, pieza, alCerrar }: PropsDeDentro) {
  const { estado } = mirada;
  const tablero = tableroDe(estado, ruta);
  if (tablero === null) return null;
  const plano = planoDe(tablero, estado, { bordes: 'puertos' });
  const viva = examinar(estado, ruta);
  return (
    <div className="puertas__encima" style={medidasDe(plano, EN_ESTRECHO - SITIO_DE_PALANCAS)}>
      <div className="puertas__abierta" data-ruta={ruta}>
        <div className="puertas__solapa">
          <button type="button" aria-label={`Cerrar ${viva?.nombre ?? ruta}`} onClick={alCerrar} />
          <span className="puertas__quien" {...pieza(ruta)}>
            <b>{viva?.nombre}</b> <span data-valor>{viva?.valor}</span>
          </span>
        </div>
        <svg className="puertas__dibujo" viewBox={`0 0 ${plano.ancho * PISTA} ${plano.alto * PISTA}`}>
          <Hilos mirada={mirada} ruta={ruta} plano={plano} pieza={pieza} conLetreros={false} />
          {[...plano.entradas, ...plano.salidas].map(({ nombre, en: [x, y], lado }) => {
            const signo = lado === 'derecha' ? 1 : -1;
            const nodo = nodoEn(mirada, ruta, nombre);
            return (
              <g key={nombre} className="puertas__puerto" transform={`translate(${x * PISTA} ${y * PISTA})`}>
                <circle className="puertas__ojal" r={4} />
                <text x={signo * 9} data-lado={lado}>
                  {nombre} {bitEn(mirada, nodo) ?? ''}
                </text>
              </g>
            );
          })}
          <Piezas
            mirada={mirada}
            anterior={anterior}
            ruta={ruta}
            plano={plano}
            pieza={pieza}
            abierta={null}
          />
        </svg>
      </div>
    </div>
  );
}

/** La fila de la tabla que forman las entradas, o `null` si alguna no es ni 0 ni 1. */
function filaActual({ tablero, entradas }: Estado): number | null {
  let fila = 0;
  for (const nombre of tablero.entradas) {
    const mv = entradas[nombre] ?? 0;
    if (mv !== 0 && mv !== TENSIONES.vdd) return null;
    fila = fila * 2 + (mv === 0 ? 0 : 1);
  }
  return fila;
}

/** Después de mover una palanca, el circuito sigue solo hasta quedarse quieto, y entonces se apunta lo que sale. */
function useQueSiga({ estado, paso, irA }: Props): () => void {
  const sigue = useRef(false);
  useEffect(() => {
    if (!sigue.current || irA === null) return undefined;
    const toca = mesaDePuertas.motor.siguiente(estado)?.tipo;
    if (toca !== 'paso' && toca !== 'apunta') {
      sigue.current = false;
      return undefined;
    }
    const espera = setTimeout(() => {
      irA(paso + 1);
    }, ENTRE_PASOS);
    return () => {
      clearTimeout(espera);
    };
  }, [estado, paso, irA]);
  return () => {
    sigue.current = true;
  };
}

function Vista(props: Props) {
  const { estado, anterior, configuracion, paso, pieza, actuar } = props;
  const [abierta, abrir] = useState<string | null>(null);
  const queSiga = useQueSiga(props);
  const mirada = mirar(estado, anterior);
  const plano = planoDe(estado.tablero, estado, { bordes: 'mandos', ...casillasDe(configuracion) });
  const ruta = abierta !== null && tableroDe(estado, abierta) !== null ? abierta : null;

  const alTocar = (evento: MouseEvent<HTMLDivElement>): void => {
    if (!(evento.target instanceof Element)) return;
    const suya = evento.target.closest('[data-caja]')?.getAttribute('data-caja') ?? null;
    if (suya !== null) {
      // Tocar otra vez la misma la cierra.
      abrir(suya === ruta ? null : suya);
      evento.preventDefault();
    } else if (evento.target.closest('.puertas__abierta, .puertas__palanca, [data-pieza]') === null)
      abrir(null);
  };
  const alTeclear = (evento: KeyboardEvent<HTMLDivElement>): void => {
    if (evento.key !== 'Escape' || ruta === null) return;
    abrir(null);
    evento.preventDefault();
    evento.stopPropagation();
  };
  const cerrar = (): void => {
    const corte = ruta?.lastIndexOf('/') ?? -1;
    abrir(ruta === null || corte === -1 ? null : ruta.slice(0, corte));
  };
  const enTiempo: CSSProperties & Readonly<Record<'--t', string>> = {
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  return (
    <div
      className="puertas"
      style={{ ...medidasDe(plano), ...enTiempo }}
      data-tabla={hayTabla(estado) ? '' : undefined}
      onClick={alTocar}
      onKeyDown={alTeclear}
    >
      <div className="puertas__mesa">
        <div className="puertas__tablero">
          <svg className="puertas__dibujo" viewBox={`0 0 ${plano.ancho * PISTA} ${plano.alto * PISTA}`}>
            <Hilos mirada={mirada} ruta="" plano={plano} pieza={pieza} conLetreros />
            <Piezas mirada={mirada} anterior={anterior} ruta="" plano={plano} pieza={pieza} abierta={ruta} />
          </svg>
          {plano.entradas.map((puerto) => (
            <Palanca
              key={puerto.nombre}
              puerto={puerto}
              mv={estado.entradas[puerto.nombre] ?? 0}
              poner={
                actuar === null
                  ? null
                  : (mv) => {
                      queSiga();
                      actuar({ tipo: 'entrada', entrada: puerto.nombre, mv });
                    }
              }
            />
          ))}
        </div>
      </div>
      {hayTabla(estado) && <Tabla estado={estado} pieza={pieza} actual={filaActual(estado)} />}
      {ruta !== null && (
        <Dentro key={ruta} mirada={mirada} anterior={anterior} ruta={ruta} pieza={pieza} alCerrar={cerrar} />
      )}
    </div>
  );
}

export default registrarVista(mesaDePuertas, {
  Vista,
  viajes: ({ sucesos, estado }) =>
    sucesos.flatMap((suceso) => {
      if (suceso.tipo !== 'apuntada') return [];
      const fila = filaActual(estado);
      const salida = estado.tablero.salidas[0];
      const leido = estado.tabla.find((otra) => otra.fila === fila)?.salidas[0]?.bit;
      if (fila === null || salida === undefined || leido === undefined || leido === null) return [];
      return [{ desde: conRuta('', salida), hacia: `tabla/fila-${fila}`, que: String(leido) }];
    }),
});
