// Cambiar cada nombre que vale siempre lo mismo por su valor.
import { esVariable, type Funcion } from './ir.ts';

// region: propagar
export function propagar(funcion: Funcion): Funcion {
  const valor = new Map<string, string>();
  const lee = (o: string): string => valor.get(o) ?? o;
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const { instrucciones } of funcion.bloques)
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
// endregion
