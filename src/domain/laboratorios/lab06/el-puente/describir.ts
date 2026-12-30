/** Cómo se llama cada acción antes de hacerla. */
import { compilarLinea } from './compilar.ts';
import { lineaPendiente, pasoPendiente } from './estado.ts';
import type { EnMarcha, Estado } from './estado.ts';
import { escribirMetodo, metodoDelDescriptor } from './nombres.ts';
import type { Accion } from './sucesos.ts';
import type { Linea } from './tipos.ts';

function escritaDe(estado: Estado, linea: Linea): string | null {
  const compilada = compilarLinea(estado.configuracion.programa, linea);
  if (compilada === null) return null;
  return compilada.compila ? compilada.llamada.escrita : compilada.escrita;
}

const EN_MARCHA: Readonly<Record<EnMarcha['fase'], string>> = {
  busca: 'Se busca el método en el objeto',
  convierte: 'El puente comprueba el argumento',
  ejecuta: 'Se ejecuta el método',
  comprueba: 'Se comprueba lo que ha vuelto',
};

function describirPaso(estado: Estado): string {
  const paso = pasoPendiente(estado);
  if (paso?.que === 'metodo') return `Se compila \`${escribirMetodo(paso.metodo.metodo)}\``;
  if (paso?.que === 'puente') {
    return `Se añade el puente \`${metodoDelDescriptor(paso.puente.nombre, paso.puente.descriptor)}\``;
  }
  if (estado.enMarcha !== null) return EN_MARCHA[estado.enMarcha.fase];
  const linea = lineaPendiente(estado);
  if (linea === undefined) return 'No queda nada que hacer';
  return `Se compila la línea \`${escritaDe(estado, linea) ?? ''}\``;
}

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'paso':
      return describirPaso(estado);
    case 'seguido':
      if (pasoPendiente(estado) !== undefined) return 'Se acaban de compilar las clases';
      return lineaPendiente(estado) === undefined
        ? 'No queda nada que hacer'
        : `Se ejecuta entera la línea ${estado.resultados.length + 1}`;
    case 'escribir': {
      const escrita = escritaDe(estado, accion.linea);
      return escrita === null ? 'Se usa una variable que no existe' : `Se escribe la línea \`${escrita}\``;
    }
  }
}
