/** Pone en marcha los módulos de WebAssembly que hace L. Sirve igual en el navegador y en Node. */
import type { Instanciar } from '#dominio/lenguaje-l/wasm/ejecutar-wasm.ts';

/** La memoria de WebAssembly crece de 64 KiB en 64 KiB. */
const BYTES_DE_PAGINA = 65_536;

export const instanciar: Instanciar = (bytes, anfitrion) => {
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(bytes), { l: { ...anfitrion } });
  const global = (nombre: string): WebAssembly.Global => {
    const exportada = exports[nombre];
    if (exportada instanceof WebAssembly.Global) return exportada;
    throw new TypeError(`El módulo no tiene la variable \`${nombre}\`.`);
  };
  const { memoria } = exports;
  if (!(memoria instanceof WebAssembly.Memory)) throw new TypeError('El módulo no enseña su memoria.');
  return {
    leer: (nombre) => {
      const valor: unknown = global(nombre).value;
      if (typeof valor === 'number' || typeof valor === 'bigint') return valor;
      throw new TypeError(`\`${nombre}\` no es un número.`);
    },
    poner: (nombre, valor) => {
      global(nombre).value = valor;
    },
    llamar: (nombre, argumentos) => {
      const funcion = exports[nombre];
      if (typeof funcion !== 'function') throw new TypeError(`El módulo no tiene la función \`${nombre}\`.`);
      const devuelto: unknown = Reflect.apply(funcion, undefined, argumentos);
      return devuelto;
    },
    memoria: () => memoria.buffer,
    llegarHasta: (bytes) => {
      const faltan = Math.ceil((bytes - memoria.buffer.byteLength) / BYTES_DE_PAGINA);
      if (faltan > 0) memoria.grow(faltan);
    },
  };
};
