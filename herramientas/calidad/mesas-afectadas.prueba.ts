import { globSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { registro } from '#ui/laboratorio/registro.ts';
import { importados, mesasAfectadas, mesasAfectadasPor } from './mesas-afectadas.ts';

const INSTRUMENTO = 'src/domain/instrumentos/ins-uno/instrumento.ts';
const MESA = 'src/domain/laboratorios/lab02/canal/mesa.ts';
const SU_VISTA = 'src/ui/laboratorios/lab02/canal/Vista.tsx';
const PRUEBA = 'pruebas/laboratorio/mesas.propiedades.ts';

const importan: Readonly<Record<string, readonly string[]>> = {
  [INSTRUMENTO]: ['uno/motor.ts'],
  'uno/motor.ts': ['numeros.ts', INSTRUMENTO],
  [MESA]: ['canal/motor.ts', 'numeros.ts'],
  [SU_VISTA]: ['canal/motor.ts', 'dibujo.ts'],
  [PRUEBA]: ['arnes.ts'],
};
const afectadas = (...mutados: readonly string[]) =>
  mesasAfectadas(
    mutados,
    { entradas: [MESA, INSTRUMENTO, SU_VISTA], pruebas: [PRUEBA] },
    (ruta) => importan[ruta] ?? [],
  );

describe('qué mesas se prueban contra un mutante', () => {
  it('la que llega al archivo, aunque sea a través de otros', () => {
    expect(afectadas('uno/motor.ts')).toEqual(['ins-uno']);
    expect(afectadas('canal/motor.ts')).toEqual(['lab02/canal']);
  });

  it('la que solo llega desde su vista', () => {
    expect(afectadas('dibujo.ts')).toEqual(['lab02/canal']);
  });

  it('todas las que comparten el archivo, y las de todos los archivos', () => {
    expect(afectadas('numeros.ts')).toEqual(['ins-uno', 'lab02/canal']);
    expect(afectadas('uno/motor.ts', 'canal/motor.ts')).toEqual(['ins-uno', 'lab02/canal']);
  });

  it('todas, si lo usa la prueba que las recorre', () => {
    expect(afectadas('arnes.ts')).toEqual(['ins-uno', 'lab02/canal']);
  });

  it('ninguna, si no lo usa nadie', () => {
    expect(afectadas('suelto.ts')).toEqual([]);
  });
});

it('sigue las importaciones relativas, las de alias y las de solo tipos, y deja fuera las de fuera', () => {
  const texto = `
    import type { Uno } from './uno.ts';
    import { dos } from '../dos.ts';
    export { tres } from '#dominio/texto/tres.ts';
    const cuatro = await import('#aplicacion/cuatro.ts');
    import { z } from 'zod';`;
  expect(importados('src/domain/a/b.ts', texto)).toEqual([
    'src/domain/a/uno.ts',
    'src/domain/dos.ts',
    'src/domain/texto/tres.ts',
    'src/application/cuatro.ts',
  ]);
});

it('de un componente de Astro lee la cabecera y los guiones, y quita lo que Vite añade a la ruta', () => {
  const texto = `---
/** Un ejemplo: import Nada from './comentado.astro' */
import Dentro from './Dentro.astro';
import tokens from '#ui/estilo/tokens.css?inline';
const { a } = Astro.props;
---
<p>import Tampoco from './texto.ts'</p>
<script>import './cliente.ts';</script>
<script type="module">import { b } from '../b.ts';</script>`;
  expect(importados('src/ui/a/Uno.astro', texto)).toEqual([
    'src/ui/a/Dentro.astro',
    'src/ui/estilo/tokens.css',
    'src/ui/a/cliente.ts',
    'src/ui/b.ts',
  ]);
});

it('sigue las hojas de estilo que importa otra', () => {
  const texto = `@import '../../laboratorios/lab02/cache/vista.css';\n@import url("./otra.css") print;\n.a { color: red }`;
  expect(importados('src/ui/instrumentos/ins-uno/vista.css', texto)).toEqual([
    'src/ui/laboratorios/lab02/cache/vista.css',
    'src/ui/instrumentos/ins-uno/otra.css',
  ]);
});

describe('con las mesas del libro', () => {
  const todas = [
    // Las mesas de muestra no están en el registro, y su dibujo también se prueba.
    ...globSync('src/ui/laboratorio/_muestra/*/Vista.tsx').map((vista) => basename(dirname(vista))),
    ...registro.instrumentos.keys(),
    ...[...registro.laboratorios.values()].flatMap(({ mesas }) => [...mesas.keys()]),
  ].sort();

  it('un motor afecta a su mesa y a pocas más', () => {
    const suyas = mesasAfectadasPor(['src/domain/laboratorios/lab11/anillo/motor.ts']);
    expect(suyas).toContain('lab11/anillo');
    expect(suyas.length).toBeLessThan(todas.length / 4);
  });

  it('lo que usa el arnés las afecta a todas, con los identificadores con los que se prueban', () => {
    expect(mesasAfectadasPor(['src/application/laboratorio/_pruebas/arnes.ts'])).toEqual(todas);
  });
});
