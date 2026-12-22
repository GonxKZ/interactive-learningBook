import { describe, expect, it } from 'vitest';
import { esDeEstaMaquina } from './acceso.ts';

const desde = (remoteAddress: string | undefined, host: string | undefined) => ({
  headers: host === undefined ? {} : { host },
  socket: { remoteAddress, localPort: 4322 },
});

describe('de dónde viene una petición', () => {
  it.each(['127.0.0.1', '::1', '::ffff:127.0.0.1'])('%s es esta máquina', (direccion) => {
    expect(esDeEstaMaquina(desde(direccion, 'localhost:4322'))).toBe(true);
  });

  it('otra máquina no entra aunque escriba el nombre de esta', () => {
    for (const direccion of ['192.168.1.20', '::ffff:192.168.1.20', '127.0.0.1.ejemplo.org', undefined])
      expect(esDeEstaMaquina(desde(direccion, 'localhost:4322'))).toBe(false);
  });

  it('esta máquina tampoco, si pregunta por el nombre de otro sitio', () => {
    for (const host of ['ejemplo.org', 'localhost:80', undefined])
      expect(esDeEstaMaquina(desde('127.0.0.1', host))).toBe(false);
  });

  it('ni si la hace una página de otro sitio', () => {
    const desdeAqui = desde('127.0.0.1', 'localhost:4322');
    const de = (origin: string): boolean =>
      esDeEstaMaquina({ ...desdeAqui, headers: { ...desdeAqui.headers, origin } });
    expect(de('http://localhost:4322')).toBe(true);
    expect(de('https://ejemplo.org')).toBe(false);
  });
});
