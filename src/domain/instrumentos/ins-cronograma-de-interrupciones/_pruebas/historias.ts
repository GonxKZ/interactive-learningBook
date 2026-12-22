/** Atajos para contar una historia en una línea de prueba. */
import { iniciar, reducir } from '../cronograma.ts';
import type { Configuracion, Estado, Fuente, Suceso } from '../cronograma.ts';

export const fuente = (nombre: string, datos: Partial<Fuente> = {}): Fuente => ({
  nombre,
  prioridad: 1,
  primera: 2,
  cada: null,
  dura: 3,
  ...datos,
});

export const conFuentes = (
  fuentes: readonly Fuente[],
  resto: Partial<Configuracion> = {},
): Configuracion => ({
  fuentes,
  seccion: null,
  ahorra: true,
  ...resto,
});

export interface Historia {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** Deja correr la historia los pasos que se digan, o hasta que no vaya a ocurrir nada más. */
export function correr(partida: Configuracion, pasos = 100): Historia {
  let estado = iniciar(partida);
  const todos: Suceso[] = [];
  for (let i = 0; i < pasos; i += 1) {
    const { estado: tras, sucesos } = reducir(estado, { tipo: 'seguir' });
    if (sucesos[0]?.tipo === 'nada-que-hacer') break;
    estado = tras;
    todos.push(...sucesos);
  }
  return { estado, sucesos: todos };
}

/** El diario en una línea: «programa 0-2, apila 2-6, 0 6-9». Un número es el manejador de esa fuente. */
export const enUnaLinea = ({ diario }: Estado): string =>
  diario.map(({ hace, fuente: de, desde, hasta }) => `${de ?? hace} ${desde}-${hasta}`).join(', ');
