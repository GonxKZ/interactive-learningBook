/**
 * La misma llamada en varios lenguajes a la vez: `figura.area()` sin saber de qué figura se trata.
 *
 * Cada franja tiene su memoria y su programa (`mundo/`) y avanza una orden por paso (`maquina.ts`).
 * Cuando una acaba su llamada espera a las demás, así que se ve cuál tiene que leer más.
 */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import { haCambiado } from '../../nucleo/motor.ts';
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { LENGUAJES } from '../comun/frases.ts';
import type { Lenguaje } from '../comun/frases.ts';
import { describir } from './describir.ts';
import { haTerminado, quedanLlamadas, todasAcabadas } from './estado.ts';
import type { Estado } from './estado.ts';
import {
  areaEsperada,
  ejecutar,
  empezarLlamada,
  ordenPendiente,
  piezasQueTocan,
  queHayEn,
  SIN_CUENTA,
} from './maquina.ts';
import type { Franja } from './maquina.ts';
import { crearMundo } from './mundo/mundo.ts';
import { narrar } from './narrar.ts';
import { nombreDeModo } from './nombres.ts';
import { examinar, nombreDePieza, piezas } from './piezas.ts';
import type { Accion, Suceso } from './sucesos.ts';
import { DESTINO, OPERACIONES } from './tipos.ts';
import type { Configuracion } from './tipos.ts';

function iniciar(pedida: Configuracion): Estado {
  const operaciones = Math.min(OPERACIONES.length, Math.max(1, Math.trunc(pedida.operaciones)));
  const configuracion = { ...pedida, operaciones };
  const cuantas = (lenguaje: Lenguaje): number =>
    configuracion.franjas.filter((otra) => otra.lenguaje === lenguaje).length;
  const vistas = new Map<string, number>();
  const franjas = configuracion.franjas.map((modo): Franja => {
    const repetida = (vistas.get(modo.lenguaje) ?? 0) + 1;
    vistas.set(modo.lenguaje, repetida);
    const id = repetida === 1 ? modo.lenguaje : `${modo.lenguaje}-${repetida}`;
    const mundo = crearMundo(id, modo, configuracion);
    const bucle = mundo.funciones.find(({ papel }) => papel === 'bucle');
    const vacia: Franja = {
      id,
      nombre: cuantas(modo.lenguaje) === 1 ? LENGUAJES[modo.lenguaje] : nombreDeModo(modo),
      modo,
      mundo,
      funcion: bucle?.id ?? id,
      orden: 0,
      registros: { rip: bucle?.direccion ?? 0 },
      terminada: true,
      pasos: 0,
      areas: [],
      suma: 0,
      veces: {},
      tocados: [],
      llamada: SIN_CUENTA,
      total: SIN_CUENTA,
    };
    const [primera] = mundo.visitas;
    return primera === undefined ? vacia : empezarLlamada(vacia, primera);
  });
  return { configuracion, llamada: 0, franjas };
}

/** Si todas han acabado la llamada en curso, las pone delante de la siguiente. */
function pasarALaSiguiente(estado: Estado): Estado {
  if (!todasAcabadas(estado) || !quedanLlamadas(estado)) return estado;
  const llamada = estado.llamada + 1;
  return {
    ...estado,
    llamada,
    franjas: estado.franjas.map((franja) => {
      const visita = franja.mundo.visitas[llamada];
      return visita === undefined ? franja : empezarLlamada(franja, visita);
    }),
  };
}

function mover(estado: Estado, cuales: (franja: Franja) => boolean): Transicion<Estado, Suceso> {
  const sucesos: Suceso[] = [];
  const franjas = estado.franjas.map((franja) => {
    const visita = franja.mundo.visitas[estado.llamada];
    if (visita === undefined || !cuales(franja)) return franja;
    const { franja: movida, suceso } = ejecutar(franja, visita);
    sucesos.push(suceso);
    return movida;
  });
  return { estado: { ...estado, franjas }, sucesos };
}

const ACABADO: readonly Suceso[] = [{ tipo: 'acabado' }];
const pendiente = ({ terminada }: Franja): boolean => !terminada;

function darUnPaso(estado: Estado): Transicion<Estado, Suceso> {
  return haTerminado(estado) ? { estado, sucesos: ACABADO } : mover(pasarALaSiguiente(estado), pendiente);
}

function hacerLaLlamada(estado: Estado): Transicion<Estado, Suceso> {
  if (haTerminado(estado)) return { estado, sucesos: ACABADO };
  let actual = pasarALaSiguiente(estado);
  const sucesos: Suceso[] = [];
  while (!todasAcabadas(actual)) {
    const paso = mover(actual, pendiente);
    actual = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  // Un registro puede acabar la llamada con lo mismo que tenía. Al verla de una vez, ese no ha cambiado.
  const cambia = (id: IdPieza): boolean => haCambiado(examinar(estado, id), examinar(actual, id));
  return {
    estado: actual,
    sucesos: sucesos.map((suceso) =>
      'piezas' in suceso ? { ...suceso, piezas: suceso.piezas.filter(cambia) } : suceso,
    ),
  };
}

function avanzarUna(estado: Estado, id: IdPieza): Transicion<Estado, Suceso> {
  if (!estado.franjas.some((franja) => franja.id === id)) {
    return { estado, sucesos: [{ tipo: 'no-existe', pieza: id }] };
  }
  if (haTerminado(estado)) return { estado, sucesos: ACABADO };
  const transicion = mover(pasarALaSiguiente(estado), (franja) => franja.id === id);
  return transicion.sucesos.some(({ tipo }) => tipo === 'espera') ? { ...transicion, estado } : transicion;
}

function tocar(estado: Estado, pieza: IdPieza): Transicion<Estado, Suceso> {
  const noExiste: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'no-existe', pieza }] };
  const tocada = nombreDePieza(estado, pieza);
  if (tocada === null) return noExiste;
  if (haTerminado(estado)) return { estado, sucesos: ACABADO };
  const listo = pasarALaSiguiente(estado);
  const franja = listo.franjas.find(({ id }) => pieza === id || pieza.startsWith(`${id}/`));
  const visita = franja?.mundo.visitas[listo.llamada];
  if (franja === undefined || visita === undefined) return noExiste;
  if (piezasQueTocan(franja, visita).includes(pieza)) return mover(listo, ({ id }) => id === franja.id);
  return {
    estado,
    sucesos: [
      {
        tipo: 'no-es-esa',
        en: franja.nombre,
        tocada,
        registros: Object.entries(franja.registros).flatMap(([registro, valor]) => {
          // Con esos dos se va al código, y aquí se dice a qué datos se puede llegar.
          if (registro === 'rip' || registro === DESTINO) return [];
          const hay = queHayEn(franja, valor);
          return hay === null ? [] : [{ registro, lleva: hay.nombre }];
        }),
        falta: ordenPendiente(franja)?.tipo ?? 'nada',
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'paso':
      return darUnPaso(estado);
    case 'llamada':
      return hacerLaLlamada(estado);
    case 'avanzar':
      return avanzarUna(estado, accion.franja);
    case 'tocar':
      return tocar(estado, accion.pieza);
  }
}

/** Con el ajuste quitado a propósito, `this` llega mal a la segunda base, y se tiene que ver. */
const ajusteEnSuSitio = ({ configuracion }: Estado): boolean => configuracion.ajuste;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab06/llamar-sin-saber-a-quien',
  iniciar,
  reducir,
  siguiente: (estado) => (haTerminado(estado) ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada franja ha sumado las áreas de las figuras que ya ha visitado',
      seCumple: ({ franjas }) =>
        franjas.every(({ areas, suma, mundo }) => {
          const esperadas = mundo.visitas.slice(0, areas.length).map(areaEsperada);
          return suma === esperadas.reduce((total, area) => total + area, 0);
        }),
      exigible: ajusteEnSuSitio,
    },
    {
      nombre: 'la función que se ejecuta es la del tipo del objeto',
      seCumple: ({ franjas, llamada }) =>
        franjas.every(({ mundo, funcion }) => {
          const figura = mundo.funciones.find(({ id }) => id === funcion)?.figura ?? null;
          return figura === null || figura === mundo.visitas[llamada]?.figura.tipo;
        }),
    },
    {
      nombre: '`rip` lleva a la función en la que está el procesador',
      seCumple: ({ franjas }) =>
        franjas.every(
          ({ mundo, funcion, registros }) =>
            registros['rip'] === (mundo.funciones.find(({ id }) => id === funcion)?.direccion ?? 0),
        ),
    },
    {
      nombre: 'cada función de C++ recibe la dirección que espera',
      seCumple: ({ franjas, llamada }) =>
        franjas.every(({ modo, mundo, funcion, registros }) => {
          const actual = mundo.funciones.find(({ id }) => id === funcion);
          if (modo.lenguaje !== 'cpp' || actual?.papel !== 'funcion') return true;
          const visita = mundo.visitas[llamada];
          // Una `std::function` se pasa ella misma: su función sabe si la figura está dentro o fuera.
          return registros['rdi'] === (modo.llamada === 'function' ? visita?.elemento : visita?.principio);
        }),
      exigible: ajusteEnSuSitio,
    },
  ],
};
