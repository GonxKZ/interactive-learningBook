/** El guion que `integraciones/buscador.ts` pone en cada página. Lo demás se trae al hacer falta. */
import { ponerEntrada } from '#ui/buscador/entrada.ts';

ponerEntrada(async () => (await import('./buscador.ts')).montar(), `${import.meta.env.BASE_URL}buscar/`);
