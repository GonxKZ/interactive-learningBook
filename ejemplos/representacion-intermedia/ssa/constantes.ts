// Cambiar cada nombre que vale siempre lo mismo por su valor.
import { esVariable, type Funcion } from './ir.ts';

/** Solo apunta un valor cuando está seguro de él. */
export function seguras({ bloques }: Funcion): Map<string, string> {
  const valor = new Map<string, string>();
  // region: seguras
  const lee = (o: string): string => valor.get(o) ?? o;
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const { instrucciones } of bloques)
      for (const { destino, operacion, operandos } of instrucciones) {
        if (destino === null || valor.has(destino)) continue;
        if (operacion !== 'copia' && operacion !== 'phi') continue;
        const [uno = '', ...otros] = operandos.map(lee);
        if (esVariable(uno) || otros.some((otro) => otro !== uno))
          continue;
        valor.set(destino, uno);
        cambia = true;
      }
  }
  // endregion
  return valor;
}

/** Supone que todo es constante y se desdice cuando ve que no. */
export function supuestas(funcion: Funcion): Map<string, string> {
  const valor = new Map(funcion.parametros.map((p) => [p, 'varios']));
  // region: supuestas
  const lee = (o: string) => (esVariable(o) ? valor.get(o) : o);
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const { instrucciones } of funcion.bloques)
      for (const { destino, operacion, operandos } of instrucciones) {
        const elige = operacion === 'copia' || operacion === 'phi';
        const vistos = new Set(elige ? operandos.map(lee) : ['varios']);
        vistos.delete(undefined); // de esos todavía no se sabe nada
        const [uno] = vistos;
        const ahora = vistos.size > 1 ? 'varios' : uno;
        if (destino === null || ahora === undefined) continue;
        if (valor.get(destino) !== ahora) cambia = true;
        valor.set(destino, ahora);
      }
  }
  // endregion
  for (const [nombre, suyo] of valor)
    if (suyo === 'varios') valor.delete(nombre);
  return valor;
}

export function sustituir(
  funcion: Funcion,
  valor: Map<string, string>,
): Funcion {
  const lee = (o: string): string => valor.get(o) ?? o;
  return {
    ...funcion,
    bloques: funcion.bloques.map(({ nombre, instrucciones, final }) => ({
      nombre,
      instrucciones: instrucciones.map((i) => ({
        ...i,
        operandos: i.operandos.map(lee),
      })),
      final:
        final.clase === 'si'
          ? { ...final, condicion: lee(final.condicion) }
          : final.clase === 'devuelve'
            ? { ...final, valor: lee(final.valor) }
            : final,
    })),
  };
}
