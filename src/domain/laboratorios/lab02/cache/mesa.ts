import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeCache } from './escenarios.ts';
import { motorDeCache } from './motor.ts';
import { DREPPER } from './publicado.ts';
import type { AccionDeMesa, ConfiguracionDeMesa, EstadoDeMesa, SucesoDeMesa } from './tipos.ts';

const { latencias, lista } = DREPPER;

const ficha: FichaDeMesa = {
  id: 'lab02/cache',
  titulo: 'La caché, línea a línea',
  resumen:
    'Un programa lee y escribe sus datos a través de una caché. Se ve cómo se parte cada dirección, qué línea entra, cuál sale, por qué falla cada acceso y qué copia de cada dato es la buena.',
  representa: [
    'Qué línea está en cada vía y qué dato hay en cada copia, con el tamaño, las vías, el reemplazo y la manera de escribir que se elijan. Los fallos del primer nivel coinciden uno a uno con los que cuenta Cachegrind en seis programas y seis geometrías.',
    'La clase de cada fallo, con la caché equivalente sin conjuntos que propusieron Hill y Smith en 1989.',
    'El orden en que cada programa toca sus datos. Se compila el mismo código que se lee en pantalla, se graban sus accesos con Valgrind y salen los mismos.',
  ],
  omite: [
    `El núcleo del modelo espera a que acabe cada acceso antes de empezar el siguiente. Uno de verdad pide varios datos a la vez, se adelanta a los recorridos regulares y no espera a sus escrituras, que deja apuntadas en un búfer. En un Pentium 4, Drepper midió unos ${lista.enOrden} ciclos por nodo en una lista que no cabía en la caché, porque sus nodos iban seguidos.`,
    `Los ciclos son una suma de latencias fijas: ${latencias.l1} en la L1d, ${latencias.l2} en la L2 y ${latencias.memoria} en la memoria. Son las que Intel daba para un Pentium M, y en otro procesador serán otras. Las líneas que bajan a la memoria no cuestan tiempo, y no se cuenta la traducción de direcciones ni lo que hacen otros núcleos.`,
    'Las cachés de casi todas las escenas son de juguete, para seguir las cuentas a ojo. En `ocho-que-se-estorban` la L1d tiene su tamaño real y la L2 está recortada de 1 MiB a 64 KiB, donde las nueve líneas caben igual.',
    'AMD no publica qué política de reemplazo usan la L1d y la L2 de Zen 4. Aquí es LRU, y por eso algún conflicto real puede ser más suave o más duro que el del modelo.',
  ],
  fuentes: [
    { recurso: 'hill-smith-1989-cache-associativity', lugar: 'pp. 1612-1630' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6.2-2.6.4, pp. 17-19' },
    { recurso: 'ostrovsky-2010-gallery-cache-effects', lugar: 'ejemplos 1, 2 y 5' },
    { recurso: 'csapp3e-2015-waside-cache-blocking', lugar: '§2, pp. 2-3' },
    { recurso: 'drepper-2007-memory', lugar: '§3.2, p. 16; §3.3.2, pp. 21-23; §6.1-6.2, pp. 48-51' },
  ],
};

export const mesaDeCache: Mesa<ConfiguracionDeMesa, EstadoDeMesa, AccionDeMesa, SucesoDeMesa> = {
  ficha,
  motor: motorDeCache,
  escenarios: escenariosDeCache,
};

export default registrar(mesaDeCache);
