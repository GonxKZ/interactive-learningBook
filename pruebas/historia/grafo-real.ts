/** El grafo de la biblioteca tal como lo sirve la instantánea sellada que está en el repositorio. */
import { fileURLToPath } from 'node:url';
import { cargarBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const REPOSITORIO = fileURLToPath(new URL('../..', import.meta.url));

export const { hipergrafo: grafoReal } = await cargarBiblioteca(REPOSITORIO);
