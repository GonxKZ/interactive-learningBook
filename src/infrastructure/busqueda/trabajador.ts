/** El trabajador que tiene el índice de nombres y busca en él. Se abre desde `en-el-navegador.ts`. */
import { esAlTrabajador } from './mensajes.ts';
import type { DelTrabajador } from './mensajes.ts';
import { crearBuscadorPorPartes, motivoDe } from './por-partes.ts';
import { nombreDeLaParte } from './direccion.ts';

const decir = (mensaje: DelTrabajador): void => {
  self.postMessage(mensaje);
};

/** Gzip empieza siempre por estos dos bytes. */
const GZIP = [0x1f, 0x8b] as const;

/** Si el servidor ha dicho que el archivo va comprimido, el navegador ya lo ha abierto. */
async function descomprimir(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  if (GZIP.some((byte, cual) => bytes[cual] !== byte)) return bytes;
  const abierto = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(abierto).arrayBuffer());
}

/** El nombre del trabajador es la carpeta en la que está el índice. */
const carpeta = new URL(self.name, self.location.href);

const buscador = crearBuscadorPorPartes({
  pedir: async (parte, deNuevo) => {
    const respuesta = await fetch(new URL(nombreDeLaParte(parte), carpeta), {
      cache: deNuevo ? 'reload' : 'default',
    });
    if (!respuesta.ok)
      throw new Error(`El índice de nombres no está en ${respuesta.url} (${respuesta.status})`);
    return descomprimir(new Uint8Array(await respuesta.arrayBuffer()));
  },
  avisar: (avance) => {
    decir({ tipo: 'avance', ...avance });
  },
  ahora: () => performance.now(),
  esperar: (milisegundos) => new Promise((seguir) => setTimeout(seguir, milisegundos)),
});

self.addEventListener('message', ({ data }: MessageEvent<unknown>) => {
  if (!esAlTrabajador(data)) return;
  if (data.tipo === 'preparar') {
    buscador.preparar().catch((error: unknown) => {
      decir({ tipo: 'avance', partes: 0, falta: motivoDe(error) });
    });
    return;
  }
  const { numero, consulta } = data;
  buscador.buscar(consulta).then(
    (hallazgos) => {
      decir({ tipo: 'respuesta', numero, hallazgos });
    },
    (error: unknown) => {
      decir({ tipo: 'fallo', numero, motivo: motivoDe(error) });
    },
  );
});
