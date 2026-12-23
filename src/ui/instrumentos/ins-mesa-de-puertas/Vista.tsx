/**
 * La mesa de puertas, vista desde arriba. A la izquierda, las palancas; en medio, el circuito entre los dos carriles
 * de la pila; a la derecha, lo que sale; y al lado, la tabla. Una puerta de cartulina se abre al tocarla, y debajo
 * están sus transistores, que son los mismos que están decidiendo lo que sale.
 */
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { cajonDe } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import { mesaDePuertas } from '#dominio/instrumentos/ins-mesa-de-puertas/instrumento.ts';
import { padreDe, tableroEn } from '#dominio/instrumentos/ins-mesa-de-puertas/nombres.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Dentro, Lineas } from './Dentro.tsx';
import type { Modo } from './Dentro.tsx';
import { componer, idDeCable, PISTA } from './geometria.ts';
import type { Opciones, Plano } from './geometria.ts';
import { Hilos } from './Hilos.tsx';
import { medidasDe } from './medidas.ts';
import type { Medidas } from './medidas.ts';
import { mirar } from './mirada.ts';
import { Palanca } from './Palanca.tsx';
import { Piezas } from './Piezas.tsx';
import { hayTabla, Tabla } from './Tabla.tsx';

type Props = PropsDeVista<typeof mesaDePuertas>;

/** Lo que se tarda en ver un paso antes de que llegue el siguiente. */
const ENTRE_PASOS = 750;

const planos = new WeakMap<Tablero, Map<string, Plano>>();
/** Lo que se monta a la vista acaba siempre igual, y son pocos circuitos: se guardan por lo que llevan. */
const montajes = new Map<string, Plano>();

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

/**
 * El circuito como quedará al acabar lo que se está montando, para que nada se mueva mientras se monta. Lo que quita o
 * encierra piezas cambia la mesa entera, y hasta ahí se cuenta.
 */
function yaMontado(estado: Estado): Tablero {
  let final = estado;
  for (const accion of estado.guion) {
    if (accion.tipo !== 'coloca' && accion.tipo !== 'cablea') break;
    final = mesaDePuertas.motor.reducir(final, accion).estado;
  }
  return final.tablero;
}

/** El plano de la mesa, con solo lo que ya está puesto. */
function planoDeLaMesa(estado: Estado, seMonta: boolean): Plano {
  if (!seMonta) return planoDe(estado.tablero, estado, { bordes: 'mandos' });
  const final = yaMontado(estado);
  const clave = JSON.stringify([final, estado.cajas]);
  const plano =
    montajes.get(clave) ?? componer(final, cajonDe(estado.cajas), { bordes: 'mandos', enOrden: true });
  montajes.set(clave, plano);
  const puestas = new Set(estado.tablero.piezas.map(({ id }) => id));
  const cables = new Set(estado.tablero.cables.map(([desde, hasta]) => idDeCable(desde, hasta)));
  return {
    ...plano,
    piezas: plano.piezas.filter(({ puesta }) => puestas.has(puesta.id)),
    ramales: plano.ramales.filter(({ id }) => cables.has(id)),
  };
}

/** Si a media historia el circuito se mete en una caja, la mesa pasa a medir otra cosa. */
const seEncierra = ({ guion }: Props['configuracion']): boolean =>
  guion.some(({ tipo }) => tipo === 'encierra');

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

/** Lo que puede fallar un dedo al ir a un cable, en píxeles. */
const PUNTERIA = [4, 8, 12];

/** Un cable es estrecho para un dedo: el toque que cae al lado va al que esté más cerca. */
function cableCercano(raiz: Element, x: number, y: number): Element | null {
  for (const lejos of PUNTERIA)
    for (let vuelta = 0; vuelta < 8; vuelta += 1) {
      const angulo = (vuelta * Math.PI) / 4;
      const alli = document.elementFromPoint(x + lejos * Math.cos(angulo), y + lejos * Math.sin(angulo));
      const cable = alli?.closest('.puertas__hilo');
      if (cable !== undefined && cable !== null && raiz.contains(cable)) return cable;
    }
  return null;
}

/** Desde aquí caben la mesa y la hoja abierta una al lado de la otra. */
const CABEN_LAS_DOS = 576;

interface Abierta {
  readonly ruta: string;
  readonly modo: Modo;
  /** Lo que medía el dibujo antes de abrirla: abierta, mide lo mismo, y la página no se mueve. */
  readonly alto: number;
}

function Vista(props: Props) {
  const { estado, anterior, configuracion, paso, medio, pieza, actuar } = props;
  const [abierta, abrir] = useState<Abierta | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const queSiga = useQueSiga(props);
  const mirada = mirar(estado, anterior);
  const plano = planoDeLaMesa(estado, configuracion.guion.length > 0);
  const enVigor = abierta !== null && tableroEn(estado, abierta.ruta) !== null ? abierta : null;

  // Al girar el teléfono o cambiar el tamaño de la ventana, la hoja vuelve a medirse cerrada.
  useEffect(() => {
    const suya = raiz.current;
    if (suya === null) return undefined;
    let ancho = suya.clientWidth;
    const vigia = new ResizeObserver(() => {
      if (Math.abs(suya.clientWidth - ancho) > 1) abrir(null);
      ancho = suya.clientWidth;
    });
    vigia.observe(suya);
    return () => {
      vigia.disconnect();
    };
  }, []);

  const levantar = (ruta: string): void => {
    const suya = raiz.current;
    if (suya === null) return;
    abrir({
      ruta,
      modo: suya.clientWidth >= CABEN_LAS_DOS ? 'lupa' : 'entera',
      alto: enVigor?.alto ?? suya.offsetHeight,
    });
  };
  const bajar = (): void => {
    const padre = enVigor === null ? null : padreDe(enVigor.ruta);
    if (padre === null) abrir(null);
    else levantar(padre);
  };
  const alTocar = (evento: MouseEvent<HTMLDivElement>): void => {
    if (!(evento.target instanceof Element)) return;
    const suya = evento.target.closest('[data-caja]')?.getAttribute('data-caja') ?? null;
    if (suya !== null) {
      // Tocar otra vez la misma la cierra.
      if (suya === enVigor?.ruta) abrir(null);
      else levantar(suya);
      evento.preventDefault();
    } else if (evento.target.closest('.puertas__abierta, .puertas__palanca, [data-pieza]') === null) {
      const cercano = cableCercano(evento.currentTarget, evento.clientX, evento.clientY);
      if (cercano === null) abrir(null);
      else
        cercano.dispatchEvent(new globalThis.MouseEvent('click', { bubbles: true, detail: evento.detail }));
    }
  };
  const alTeclear = (evento: KeyboardEvent<HTMLDivElement>): void => {
    if (evento.key !== 'Escape' || enVigor === null) return;
    bajar();
    evento.preventDefault();
    evento.stopPropagation();
  };
  const poner =
    actuar === null
      ? null
      : (entrada: string, mv: number): void => {
          queSiga();
          actuar({ tipo: 'entrada', entrada, mv });
        };
  const medidas: Medidas = {
    ...medidasDe(plano),
    '--renglones': estado.tablero.entradas.length + estado.tablero.salidas.length,
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
    ...(enVigor !== null && { '--cabe': `${enVigor.alto}px` }),
  };
  return (
    <div
      ref={raiz}
      className="puertas"
      style={medidas}
      data-tabla={hayTabla(estado) ? '' : undefined}
      data-con-cajas={mirada.red.cajas.length > 0 ? '' : undefined}
      data-se-monta={seEncierra(configuracion) ? '' : undefined}
      data-abierta={enVigor?.modo}
      onClick={alTocar}
      onKeyDown={alTeclear}
    >
      <div className="puertas__campo banco__desliza">
        <div className="puertas__mesa">
          <div className="puertas__tablero puertas__plano">
            <svg className="puertas__dibujo" viewBox={`0 0 ${plano.ancho * PISTA} ${plano.alto * PISTA}`}>
              <Hilos mirada={mirada} ruta="" plano={plano} pieza={pieza} conLetreros />
              <Piezas
                mirada={mirada}
                anterior={anterior}
                ruta=""
                plano={plano}
                pieza={pieza}
                abierta={enVigor?.ruta.split('/')[0] ?? null}
              />
            </svg>
            {plano.entradas.map((puerto) => (
              <Palanca
                key={puerto.nombre}
                puerto={puerto}
                mv={estado.entradas[puerto.nombre] ?? 0}
                enPapel={medio === 'papel'}
                poner={
                  poner === null
                    ? null
                    : (mv) => {
                        poner(puerto.nombre, mv);
                      }
                }
              />
            ))}
          </div>
        </div>
        {hayTabla(estado) && <Tabla estado={estado} pieza={pieza} actual={filaActual(estado)} />}
      </div>
      {enVigor?.modo === 'lupa' && <Lineas ruta={enVigor.ruta} />}
      {enVigor !== null && (
        <Dentro
          key={enVigor.ruta}
          mirada={mirada}
          anterior={anterior}
          ruta={enVigor.ruta}
          modo={enVigor.modo}
          pieza={pieza}
          planoDe={(tablero, opciones) => planoDe(tablero, estado, opciones)}
          poner={poner}
          alCerrar={bajar}
        />
      )}
    </div>
  );
}

export default registrarVista(mesaDePuertas, {
  Vista,
  guardadaEn: (id, estado) => {
    const padre = mesaDePuertas.motor.examinar(estado, id)?.padre ?? null;
    return padre === 'tabla' ? null : padre;
  },
  viajes: ({ sucesos, estado }) =>
    sucesos.flatMap((suceso) => {
      if (suceso.tipo !== 'apuntada') return [];
      const fila = filaActual(estado);
      const salida = estado.tablero.salidas[0];
      const leido = estado.tabla.find((otra) => otra.fila === fila)?.salidas[0]?.bit;
      if (fila === null || salida === undefined || leido === undefined || leido === null) return [];
      return [{ desde: salida, hacia: `tabla/fila-${fila}`, que: String(leido) }];
    }),
});
