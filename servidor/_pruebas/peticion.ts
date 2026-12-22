/** Peticiones con la dirección tal cual: `fetch` quitaría los `..` antes de enviarla. */
import { request } from 'node:http';
import type { IncomingHttpHeaders } from 'node:http';

export interface Respuesta {
  readonly estado: number;
  readonly cabeceras: IncomingHttpHeaders;
  readonly cuerpo: Buffer;
}

export function pedir(
  puerto: number,
  direccion: string,
  cabeceras: Readonly<Record<string, string>> = {},
  metodo = 'GET',
): Promise<Respuesta> {
  return new Promise((resolver, rechazar) => {
    const peticion = request(
      { host: '127.0.0.1', port: puerto, path: direccion, method: metodo, headers: cabeceras, agent: false },
      (respuesta) => {
        const trozos: Buffer[] = [];
        respuesta.on('data', (trozo: Buffer) => trozos.push(trozo));
        respuesta.on('error', rechazar);
        respuesta.on('end', () => {
          resolver({
            estado: respuesta.statusCode ?? 0,
            cabeceras: respuesta.headers,
            cuerpo: Buffer.concat(trozos),
          });
        });
      },
    );
    peticion.on('error', rechazar);
    peticion.end();
  });
}
