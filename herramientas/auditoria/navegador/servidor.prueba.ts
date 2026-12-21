import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { servirCarpeta } from './servidor.ts';
import type { Servidor } from './servidor.ts';

let carpeta = '';
let servidor: Servidor | null = null;

beforeAll(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'auditoria-servidor-'));
  await mkdir(join(carpeta, 'libro', 'tlb'), { recursive: true });
  await writeFile(join(carpeta, 'index.html'), '<h1>Portada</h1>');
  await writeFile(join(carpeta, 'libro', 'tlb', 'index.html'), '<h1>TLB</h1>');
  await writeFile(join(carpeta, 'estilo.css'), 'body{}');
  await writeFile(join(carpeta, '404.html'), '<h1>No está</h1>');
  servidor = await servirCarpeta(carpeta);
});

afterAll(async () => {
  await servidor?.cerrar();
  await rm(carpeta, { recursive: true, force: true });
});

const pedir = async (ruta: string) => {
  const respuesta = await fetch(`${servidor?.origen ?? ''}${ruta}`, { redirect: 'manual' });
  return {
    estado: respuesta.status,
    tipo: respuesta.headers.get('content-type'),
    cuerpo: await respuesta.text(),
    destino: respuesta.headers.get('location'),
  };
};

describe('servidor del sitio construido', () => {
  it('escucha solo en la máquina, en un puerto libre', () => {
    expect(servidor?.origen).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/u);
  });

  it('sirve cada carpeta por su index.html, con su tipo', async () => {
    expect(await pedir('/')).toMatchObject({
      estado: 200,
      cuerpo: '<h1>Portada</h1>',
      tipo: 'text/html; charset=utf-8',
    });
    expect(await pedir('/libro/tlb/')).toMatchObject({ estado: 200, cuerpo: '<h1>TLB</h1>' });
    expect(await pedir('/estilo.css')).toMatchObject({ estado: 200, tipo: 'text/css; charset=utf-8' });
  });

  it('una carpeta sin barra final se redirige, como en el sitio publicado', async () => {
    expect(await pedir('/libro/tlb')).toMatchObject({ estado: 301, destino: '/libro/tlb/' });
  });

  it('lo que no existe da 404 con la página de error del sitio', async () => {
    expect(await pedir('/libro/no-existe/')).toMatchObject({ estado: 404, cuerpo: '<h1>No está</h1>' });
  });

  it('da igual que la carpeta se nombre con barra final', async () => {
    const otro = await servirCarpeta(`${carpeta}/`);
    try {
      expect((await fetch(`${otro.origen}/libro/tlb/`)).status).toBe(200);
    } finally {
      await otro.cerrar();
    }
  });

  it('no deja salir de la carpeta', async () => {
    expect((await pedir('/../../etc/passwd')).estado).toBe(404);
    expect((await pedir('/%2e%2e/%2e%2e/etc/passwd')).estado).toBe(404);
  });
});
