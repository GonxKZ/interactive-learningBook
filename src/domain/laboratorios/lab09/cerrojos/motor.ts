/** Motor de la mesa `lab09/cerrojos`: hilos que quieren entrar de uno en uno, en todos los órdenes posibles. */
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import { promesaDe } from './algoritmos.ts';
import { buscar, pasoHacia, pasosPosibles, type Paso } from './busqueda.ts';
import {
  avanzar,
  estaAtascada,
  estaEnMarcha,
  frenoDe,
  hayDosDentro,
  iniciarMaquina,
  lineaDe,
  vaciar,
  type Avance,
} from './maquina.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './textos.ts';
import type { Accion, Configuracion, Cuentas, Estado, Motivo, Suceso } from './tipos.ts';

const rechazar = (estado: Estado, hilo: number, motivo: Motivo): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', hilo, motivo }],
});

/** Lo que suman a las cuentas unos sucesos. */
function contar({ cuenta, cuentas }: Estado, sucesos: readonly Suceso[], enElNucleo: boolean): Cuentas {
  if (!cuenta) return cuentas;
  const relecturas = sucesos.reduce(
    (suma, suceso) => suma + ('releen' in suceso ? suceso.releen.length : 0),
    cuentas.relecturas,
  );
  return {
    entradas: [
      ...cuentas.entradas,
      ...sucesos.flatMap((suceso) => (suceso.tipo === 'entra' ? [suceso.hilo] : [])),
    ],
    relecturas,
    llamadas: cuentas.llamadas + Number(enElNucleo),
  };
}

function seguir(
  estado: Estado,
  { maquina, sucesos }: Avance,
  enElNucleo: boolean,
): Transicion<Estado, Suceso> {
  const { algoritmo } = estado;
  const frenos = maquina.hilos.flatMap((_, orden) => {
    const freno = frenoDe(algoritmo, maquina, orden + 1);
    return freno === null || freno.tipo === 'terminado' ? [] : [{ hilo: orden + 1, freno }];
  });
  const atasco: readonly Suceso[] = estaAtascada(algoritmo, maquina) ? [{ tipo: 'atasco', frenos }] : [];
  return {
    estado: { ...estado, maquina, cuentas: contar(estado, sucesos, enElNucleo) },
    sucesos: [...sucesos, ...atasco],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { algoritmo, memoria, maquina } = estado;
  if (accion.tipo === 'buscar') {
    const { meta } = accion;
    if (estado.cuenta && meta !== null) return rechazar(estado, 0, { tipo: 'no-se-busca' });
    if (meta === estado.busca) return rechazar(estado, 0, { tipo: 'ya-se-busca' });
    return { estado: { ...estado, busca: meta }, sucesos: [{ tipo: 'busca', meta }] };
  }
  const { hilo } = accion;
  if (maquina.hilos[hilo - 1] === undefined) return rechazar(estado, hilo, { tipo: 'no-hay-hilo' });
  if (accion.tipo === 'vaciar') {
    const llegada = vaciar(algoritmo, maquina, hilo);
    return llegada === null
      ? rechazar(estado, hilo, { tipo: 'bufer-vacio' })
      : seguir(estado, llegada, false);
  }
  const avance = avanzar(algoritmo, memoria, maquina, hilo);
  if (!estaEnMarcha(avance)) return rechazar(estado, hilo, avance);
  const linea = lineaDe(algoritmo, maquina, hilo);
  const enElNucleo = linea?.tipo === 'avisar' || (linea?.tipo === 'dormir' && linea.si !== undefined);
  return seguir(estado, avance, enElNucleo);
}

const alternativas = ({ algoritmo, maquina }: Estado): readonly Paso[] => pasosPosibles(algoritmo, maquina);

/** Va a lo que se busca por el camino más corto. Si no se puede, avanza el que va por una línea menor. */
function siguiente(estado: Estado): Paso | null {
  const { algoritmo, memoria, maquina, busca } = estado;
  const directo = busca === null ? null : pasoHacia(algoritmo, memoria, maquina, busca);
  if (directo !== null) return directo;
  const linea = ({ hilo }: Paso): number => maquina.hilos[hilo - 1]?.linea ?? 0;
  const [primero = null, ...otros] = alternativas(estado);
  return otros.reduce<Paso | null>((mejor, paso) => {
    if (mejor?.tipo !== paso.tipo) return mejor;
    return linea(paso) < linea(mejor) ? paso : mejor;
  }, primero);
}

/** Quien ha pasado de una línea que coge un cerrojo y no lo ha soltado todavía, lo tiene. */
function cadaCualTieneLosSuyos({ algoritmo, maquina }: Estado): boolean {
  return maquina.hilos.every(({ linea }, orden) => {
    if (lineaDe(algoritmo, maquina, orden + 1)?.tipo !== 'dentro') return true;
    const hechas = algoritmo.hilos[orden]?.slice(0, linea - 1) ?? [];
    return hechas.every((una) => una.tipo !== 'tomar' || maquina.cerrojos[una.cerrojo] === orden + 1);
  });
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'nunca hay dos dentro a la vez',
    seCumple: ({ algoritmo, maquina }) => !hayDosDentro(algoritmo, maquina),
    exigible: ({ algoritmo, memoria }) => promesaDe(algoritmo, memoria).exclusion,
  },
  {
    nombre: 'si alguien quiere entrar, alguien puede avanzar',
    seCumple: ({ algoritmo, maquina }) => !estaAtascada(algoritmo, maquina),
    exigible: ({ algoritmo, memoria }) => promesaDe(algoritmo, memoria).avance,
  },
  { nombre: 'quien está dentro tiene los cerrojos que ha cogido', seCumple: cadaCualTieneLosSuyos },
  {
    nombre: 'un hilo dormido no avanza y no tiene nada pendiente en su búfer',
    seCumple: ({ algoritmo, maquina }) =>
      maquina.dormidos.every(
        ({ hilo }) =>
          frenoDe(algoritmo, maquina, hilo)?.tipo === 'dormido' &&
          maquina.hilos[hilo - 1]?.bufer.length === 0,
      ),
  },
  {
    nombre: 'la búsqueda encuentra un estado justo cuando se ha llegado a él',
    seCumple: ({ algoritmo, memoria, maquina, cuenta }) => {
      const tabla = cuenta ? null : buscar(algoritmo, memoria);
      return (
        tabla === null ||
        ((tabla.faltan(maquina, 'atasco') === 0) === estaAtascada(algoritmo, maquina) &&
          (tabla.faltan(maquina, 'dos-dentro') === 0) === hayDosDentro(algoritmo, maquina))
      );
    },
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab09/cerrojos',
  iniciar: (configuracion) => ({
    ...configuracion,
    maquina: iniciarMaquina(configuracion.algoritmo),
    cuentas: { entradas: [], relecturas: 0, llamadas: 0 },
  }),
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
