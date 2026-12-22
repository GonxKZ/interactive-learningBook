/**
 * Un guion de enlazado que se puede cambiar, el programa que sale de él y lo que pasa al encender el chip.
 *
 * Una historia va del texto a `main`: el enlazador coloca una sección en cada paso, se graba la flash, el
 * procesador lee dos palabras y el arranque copia y borra lo que digan los nombres del guion.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  borrar,
  copiar,
  correr,
  leerTabla,
  pilaSinMemoria,
  seGraba,
  simboloDe,
  variables,
} from './arranque.ts';
import type { Fallo } from './arranque.ts';
import { enlazar } from './enlace.ts';
import type { Enlace, SeccionColocada } from './enlace.ts';
import type { Accion, Configuracion, Estado, Fase, Hecho, Suceso } from './estado.ts';
import { cambiadas, examinar, primerNivel } from './piezas.ts';
import { PROGRAMAS } from './programas.ts';
import { describir, narrar } from './textos.ts';

/** Con más texto que este no es un guion, y colocarlo tardaría. */
const LETRAS = 4000;

const iniciar = (configuracion: Configuracion): Estado => ({
  configuracion,
  enlace: null,
  fase: { tipo: 'escrito' },
  registros: null,
  escrito: { copia: null, ceros: null },
  final: null,
});

/** Las secciones que se ven. Una vacía no llega al ejecutable. */
const visibles = ({ secciones }: Enlace): readonly SeccionColocada[] =>
  secciones.filter(({ tamano }) => tamano > 0);

export const bytesGrabados = ({ secciones }: Enlace): number => {
  const suyas = secciones.filter(seGraba);
  const principio = Math.min(...suyas.map(({ lma }) => lma));
  return suyas.length === 0 ? 0 : Math.max(...suyas.map(({ lma, tamano }) => lma + tamano)) - principio;
};

interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const seguir = (
  estado: Estado,
  tipo: Exclude<Fase['tipo'], 'colocando' | 'perdido'>,
  hecho: Hecho,
): Paso => ({
  estado: { ...estado, fase: { tipo } },
  hecho,
});
const perder = (estado: Estado, fallo: Fallo): Paso => ({
  estado: { ...estado, fase: { tipo: 'perdido', fallo } },
  hecho: { tipo: 'falla', fallo },
});
const nada = (estado: Estado): Paso => ({ estado, hecho: { tipo: 'no-queda-nada' } });

function colocar(estado: Estado, enlace: Enlace, hechas: number): Paso {
  const seccion = visibles(enlace)[hechas];
  if (seccion !== undefined) {
    return {
      estado: { ...estado, enlace, fase: { tipo: 'colocando', hechas: hechas + 1 } },
      hecho: { tipo: 'coloca', seccion },
    };
  }
  const { quejas } = enlace;
  return quejas.length > 0
    ? seguir({ ...estado, enlace }, 'no-enlaza', { tipo: 'se-queja', quejas })
    : seguir({ ...estado, enlace }, 'enlazado', { tipo: 'enlaza', bytes: bytesGrabados(enlace) });
}

function leerPalabras(estado: Estado, enlace: Enlace): Paso {
  const registros = leerTabla(enlace);
  if ('clase' in registros) return perder(estado, registros);
  return seguir({ ...estado, registros }, 'leida', { tipo: 'lee-la-tabla', ...registros });
}

function copiarDatos(estado: Estado, enlace: Enlace): Paso {
  const copia = copiar(enlace);
  if ('clase' in copia) return perder(estado, copia);
  const escrito = { ...estado.escrito, copia };
  const esLaCaja = variables(enlace, escrito).caja.every(({ x, v }, i) => {
    const palabras = PROGRAMAS[estado.configuracion.programa].caja;
    return x === palabras[2 * i] && v === palabras[2 * i + 1];
  });
  return seguir({ ...estado, escrito }, 'copiada', { tipo: 'copia', tramo: copia, esLaCaja });
}

function borrarCeros(estado: Estado, enlace: Enlace): Paso {
  const ceros = borrar(enlace);
  if ('clase' in ceros) return perder(estado, ceros);
  const escrito = { ...estado.escrito, ceros };
  const pasos = simboloDe(enlace, 'pasos') ?? 0;
  const faltaAlgo = pasos < ceros.desde || pasos >= ceros.hasta;
  return seguir({ ...estado, escrito }, 'borrada', { tipo: 'borra', tramo: ceros, faltaAlgo });
}

function ejecutarMain(estado: Estado, enlace: Enlace): Paso {
  const sinPila = pilaSinMemoria(enlace);
  if (sinPila !== null) return perder(estado, sinPila);
  const final = correr(variables(enlace, estado.escrito), PROGRAMAS[estado.configuracion.programa].pasos);
  return seguir({ ...estado, final }, 'en-marcha', { tipo: 'corre', final });
}

function avanzar(estado: Estado): Paso {
  const { configuracion, enlace, fase } = estado;
  if (fase.tipo === 'escrito') {
    const { entradas, pide } = PROGRAMAS[configuracion.programa];
    return colocar(estado, enlazar(configuracion.guion, entradas, pide), 0);
  }
  if (enlace === null) return nada(estado);
  switch (fase.tipo) {
    case 'colocando':
      return colocar(estado, enlace, fase.hechas);
    case 'enlazado': {
      const secciones = enlace.secciones.filter(seGraba);
      return seguir(estado, 'grabado', { tipo: 'graba', bytes: bytesGrabados(enlace), secciones });
    }
    case 'grabado':
      return leerPalabras(estado, enlace);
    case 'leida':
      return copiarDatos(estado, enlace);
    case 'copiada':
      return borrarCeros(estado, enlace);
    case 'borrada':
      return ejecutarMain(estado, enlace);
    case 'no-enlaza':
    case 'en-marcha':
    case 'perdido':
      return nada(estado);
  }
}

function dar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'cambiar-guion':
      return {
        estado: iniciar({ ...estado.configuracion, guion: accion.guion.slice(0, LETRAS) }),
        hecho: { tipo: 'guion-nuevo' },
      };
    case 'cambiar-programa':
      return {
        estado: iniciar({ ...estado.configuracion, programa: accion.programa }),
        hecho: { tipo: 'programa-nuevo', programa: accion.programa },
      };
  }
}

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado, hecho } = dar(antes, accion);
  return { estado, sucesos: [{ hecho, piezas: cambiadas(antes, estado) }] };
}

const HA_ACABADO: readonly Fase['tipo'][] = ['no-enlaza', 'en-marcha', 'perdido'];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-guion-de-enlazado',
  iniciar,
  reducir,
  siguiente: ({ fase }) => (HA_ACABADO.includes(fase.tipo) ? null : { tipo: 'avanzar' }),
  describir,
  narrar,
  piezas: primerNivel,
  examinar,
  invariantes: [
    {
      nombre: 'en un programa que enlaza, dos secciones no comparten ninguna dirección',
      seCumple: ({ enlace }) =>
        (enlace?.quejas.length === 0 ? enlace.secciones : []).every((una, i, todas) =>
          todas
            .slice(i + 1)
            .every((otra) => una.vma + una.tamano <= otra.vma || otra.vma + otra.tamano <= una.vma),
        ),
    },
    {
      nombre: 'un programa del que el enlazador se queja no llega al chip',
      seCumple: ({ enlace, fase }) =>
        (enlace?.quejas ?? []).length === 0 || ['escrito', 'colocando', 'no-enlaza'].includes(fase.tipo),
    },
    {
      nombre: 'la huella solo se sabe si se sabe con qué ha empezado cada variable',
      seCumple: ({ enlace, escrito, final }) => {
        if (enlace === null || final === null || final.huella === null) return true;
        const { caja, pasos } = variables(enlace, escrito);
        return pasos !== null && caja.every(({ x, v }) => x !== null && v !== null);
      },
    },
  ],
};
