/** Lo que calculan los instrumentos del capítulo, comparado con lo que ha salido al ejecutar sus programas. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { camposDeBits } from '#dominio/instrumentos/ins-campos-de-bits/instrumento.ts';
import { bytesDe as bytesDePalabras } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';
import { leidaEnOtraMaquina } from '#dominio/instrumentos/ins-leida-en-otra-maquina/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-leida-en-otra-maquina/instrumento.ts';
import { MAQUINAS } from '#dominio/instrumentos/ins-leida-en-otra-maquina/maquinas.ts';
import type { IdMaquina } from '#dominio/instrumentos/ins-leida-en-otra-maquina/maquinas.ts';

function salidaDe(ejemplo: string, paso: string): string {
  const texto = readFileSync(`ejemplos/structs-por-dentro/${ejemplo}/resultados.json`, 'utf8');
  const datos: unknown = JSON.parse(texto);
  if (typeof datos !== 'object' || datos === null || !('pasos' in datos) || !Array.isArray(datos.pasos))
    throw new Error(`no se entiende el resultado de ${ejemplo}`);
  const pasos: readonly unknown[] = datos.pasos;
  for (const suyo of pasos)
    if (typeof suyo === 'object' && suyo !== null && 'id' in suyo && suyo.id === paso && 'salida' in suyo)
      return String(suyo.salida);
  throw new Error(`${ejemplo} no tiene el paso ${paso}`);
}

/** Los bytes de un volcado de `xxd`: la posición, los grupos de cuatro cifras y, tras dos espacios, el texto. */
const deUnVolcado = (texto: string): readonly number[] =>
  texto
    .split('\n')
    .flatMap(
      (linea) => (/^[\da-f]{8}: ((?:[\da-f]{2,4} )+)/u.exec(linea)?.[1] ?? '').match(/[\da-f]{2}/gu) ?? [],
    )
    .map((byte) => Number.parseInt(byte, 16));

function archivoDe(configuracion: Configuracion): readonly number[] {
  const { motor } = leidaEnOtraMaquina;
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado.archivo;
}

describe('la struct, en cada máquina', () => {
  const volcados = salidaDe('volcar', 'volcados');

  test.each<[IdMaquina, string]>([
    ['x86-64', 'x86_64-linux-gnu'],
    ['i386', 'i386-linux-gnu'],
    ['s390x', 's390x-linux-gnu'],
  ])('en %s son los bytes que compila Clang', (id, nombre) => {
    const [, resto = ''] = volcados.split(`${nombre}\n`);
    const suyo = resto.split(/^\S+-linux-gnu$/mu)[0] ?? '';
    const bytes = deUnVolcado(suyo);
    expect(bytes.length).toBeGreaterThan(0);
    expect(archivoDe({ escribe: id, lee: id, manera: 'volcada' })).toEqual(bytes);
  });

  test('campo a campo son los que escribe `portatil.c`', () => {
    expect(archivoDe({ escribe: 'x86-64', lee: 'x86-64', manera: 'campo-a-campo' })).toEqual(
      deUnVolcado(salidaDe('volcar', 'campo-a-campo')),
    );
  });

  test.each<[IdMaquina, string]>([
    ['x86-64', 'x86_64-linux-gnu'],
    ['aarch64', 'aarch64-linux-gnu'],
    ['i386', 'i386-linux-gnu'],
  ])('en %s, el double mide y se alinea como dice Clang', (id, nombre) => {
    const linea = salidaDe('en-cada-maquina', 'medir')
      .split('\n')
      .find((candidata) => candidata.startsWith(nombre));
    const [, bytes, alineacion] = (linea ?? '').match(/\d+(?=\s|$)/gu)?.map(Number) ?? [];
    expect(MAQUINAS[id].tipos.double).toEqual({ bytes, alineacion });
  });
});

test('los campos de bits quedan en los bytes que imprime el programa', () => {
  const escena = camposDeBits.escenarios.find(({ id }) => id === 'cambiar-un-campo');
  if (escena === undefined) throw new Error('falta la escena');
  const bytes = bytesDePalabras(camposDeBits.motor.iniciar(escena.configuracion).memoria);
  const [impresos = ''] = salidaDe('bits', 'ejecutar').split('  ');
  expect(bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ')).toBe(impresos);
});
