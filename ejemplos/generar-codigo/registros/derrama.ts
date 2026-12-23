// Mandar un valor a la pila: se carga antes de cada uso y se guarda
// después de cada escritura.
import { elige, simplifica } from './colorea.ts';
import type { Funcion, Instruccion } from './ir.ts';
import { interferencias, lineasDe } from './vivos.ts';

const mueve = (
  destino: string | null,
  operacion: string,
  ...operandos: string[]
): Instruccion => ({ destino, operacion, operandos, sigue: [] });

// region: derrama
export function derrama(funcion: Funcion, cual: string): Funcion {
  let numero = 0;
  const parte = (i: Instruccion): Instruccion[] => {
    if (i.destino !== cual && !i.operandos.includes(cual)) return [i];
    numero += 1;
    const corto = `${cual}.${numero}`;
    const nueva = {
      ...i,
      destino: i.destino === cual ? corto : i.destino,
      operandos: i.operandos.map((o) => (o === cual ? corto : o)),
    };
    const antes = mueve(corto, 'carga', `[${cual}]`);
    const despues = mueve(null, 'guarda', `[${cual}]`, corto);
    return [
      ...(i.operandos.includes(cual) ? [antes] : []),
      nueva,
      ...(i.destino === cual ? [despues] : []),
    ];
  };
  const bloques = funcion.bloques.map(({ nombre, instrucciones }) => ({
    nombre,
    instrucciones: instrucciones.flatMap(parte),
  }));
  // Un parámetro llega en su registro y se guarda nada más entrar.
  if (funcion.parametros.includes(cual))
    bloques[0]?.instrucciones.unshift(
      mueve(null, 'guarda', `[${cual}]`, cual),
    );
  return { ...funcion, bloques };
}
// endregion

/** Los bloques a los que se puede volver saliendo de ellos. */
function enBucle({ bloques }: Funcion): Set<string> {
  const sigue = new Map(
    bloques.map((b) => [b.nombre, b.instrucciones.at(-1)?.sigue ?? []]),
  );
  const vuelve = (nombre: string): boolean => {
    const vistos = new Set<string>();
    const quedan = [...(sigue.get(nombre) ?? [])];
    for (let b = quedan.pop(); b !== undefined; b = quedan.pop()) {
      if (b === nombre) return true;
      if (!vistos.has(b)) quedan.push(...(sigue.get(b) ?? []));
      vistos.add(b);
    }
    return false;
  };
  return new Set(bloques.map((b) => b.nombre).filter(vuelve));
}

// region: usos
/** Cuántas veces se toca cada valor. Dentro de un bucle cuenta por diez. */
export function usosDe(funcion: Funcion): Map<string, number> {
  const usos = new Map<string, number>();
  const bucle = enBucle(funcion);
  for (const { nombre, instrucciones } of funcion.bloques)
    for (const { destino, operacion, operandos } of instrucciones)
      for (const valor of [destino ?? '', ...operandos]) {
        // Lo que ya va y viene de la pila no se puede acortar más.
        const veces = /carga|guarda/.test(operacion) ? Infinity : 1;
        const peso = bucle.has(nombre) ? 10 : 1;
        usos.set(valor, (usos.get(valor) ?? 0) + veces * peso);
      }
  return usos;
}
// endregion

// region: asigna
export type Asignada = {
  funcion: Funcion;
  sitios: Map<string, number | 'pila'>;
  derramados: string[];
};
/** Colorea, y si algo no cabe lo manda a la pila y vuelve a empezar. */
export function asigna(funcion: Funcion, k: number): Asignada {
  if ((lineasDe(funcion)[0]?.antes.size ?? 0) > k)
    throw new Error('los parámetros ya llegan ocupando más registros');
  const grafo = interferencias(funcion);
  const apartados = simplifica(grafo, k, usosDe(funcion));
  const sitios = elige(grafo, k, apartados);
  const [fuera] = [...sitios].find(([, sitio]) => sitio === 'pila') ?? [];
  if (fuera === undefined) return { funcion, sitios, derramados: [] };
  const otra = asigna(derrama(funcion, fuera), k);
  return { ...otra, derramados: [fuera, ...otra.derramados] };
}
// endregion

/** Cuántos valores hay vivos a la vez, como mucho. */
export const presion = (funcion: Funcion): number =>
  Math.max(...lineasDe(funcion).map(({ antes }) => antes.size));
