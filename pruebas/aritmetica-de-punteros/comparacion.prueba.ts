import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { casoDe, correrElMotor } from './casos.ts';

const Respuesta = z.tuple([z.number(), z.number().nullable(), z.number().nullable()]);

const archivo = join(import.meta.dirname, 'evidencias', 'comparacion.jsonl');
const [, ...lineas] = (await readFile(archivo, 'utf8')).trim().split('\n');
const casos = lineas.map((linea) => {
  const [semilla, gcc, clang] = Respuesta.parse(JSON.parse(linea));
  return { semilla, gcc, clang, motor: correrElMotor(casoDe(semilla)) };
});

describe('el instrumento dice lo mismo que los compiladores', () => {
  it('hay casos de todas las clases', () => {
    expect(casos.length).toBeGreaterThanOrEqual(2000);
    const motivos = new Set(casos.map(({ motor }) => motor.motivo));
    expect(motivos).toEqual(
      new Set([null, 'calcular-fuera', 'leer-el-final', 'ordenar-dos-arrays', 'restar-dos-arrays']),
    );
    expect(casos.filter(({ motor }) => motor.resultado !== null && !motor.soloEnC).length).toBeGreaterThan(
      300,
    );
  });

  it('Clang acepta lo que el motor deja pasar, con el mismo resultado, y rechaza lo demás', () => {
    const desacuerdos = casos.filter(
      ({ motor, clang }) => !(motor.soloEnC && clang === null) && clang !== motor.resultado,
    );
    expect(desacuerdos).toEqual([]);
  });

  it('GCC también, salvo que admite calcular una dirección fuera del array si no se lee', () => {
    const desacuerdos = casos.filter(
      ({ motor, gcc }) =>
        !(motor.soloEnC && gcc === null) && motor.motivo !== 'calcular-fuera' && gcc !== motor.resultado,
    );
    expect(desacuerdos).toEqual([]);
  });
});
