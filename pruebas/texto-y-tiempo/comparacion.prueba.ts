/**
 * Lo que GCC y Clang hicieron con miles de programas al azar, guardado por `comparar.ts`, frente a lo
 * que dice hoy el motor. No necesita compiladores: si el motor cambia de opinión sobre un programa,
 * esta prueba falla y hay que volver a compilar para saber quién tiene razón.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { correr } from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import { comparar, resumir } from './acuerdo.ts';
import { escribirEvidencias, fuenteDe, huellaDe, leerEvidencias, recuperar } from './comparar.ts';
import { generarPrograma } from '#dominio/instrumentos/ins-texto-y-tiempo/_pruebas/generador.ts';

const guardado = readFileSync(new URL('evidencias/comparacion.jsonl', import.meta.url), 'utf8');
const evidencias = leerEvidencias(guardado);
// Bajo mutación, uno de cada diez programas basta para matar a los mutantes y la prueba no se eterniza.
const paso = process.env['STRYKER_MUTATOR_WORKER'] === undefined ? 1 : 10;
const muestra = evidencias.programas.filter((_, indice) => indice % paso === 0);

describe('el motor frente a GCC y Clang', () => {
  it('guarda miles de programas, con los compiladores que los ejecutaron', () => {
    expect(evidencias.programas.length).toBeGreaterThanOrEqual(3000);
    expect(evidencias.compiladores.gcc).toMatch(/^gcc /);
    expect(evidencias.compiladores.clang).toMatch(/clang version /);
  });

  it('lee las evidencias sin perder nada de lo que se escribió', () => {
    expect(escribirEvidencias(evidencias)).toBe(guardado);
    expect(() => leerEvidencias('[]\n')).toThrow('Evidencias mal guardadas');
    expect(() => leerEvidencias(`${guardado.split('\n')[0] ?? ''}\n7\n`)).toThrow('Programa mal guardado');
  });

  it('da lo mismo que observaron los compiladores en cada uno', () => {
    const desacuerdos: string[] = [];
    for (const { semilla, huella, observaciones } of muestra) {
      const programa = generarPrograma(semilla);
      if (huellaDe(fuenteDe(programa)) !== huella) {
        desacuerdos.push(`semilla ${semilla}: el generador ya no escribe el programa que se compiló`);
        continue;
      }
      const veredicto = comparar(resumir(correr(programa)), recuperar(observaciones));
      if (!veredicto.acuerdan) desacuerdos.push(`semilla ${semilla}: ${veredicto.desacuerdos.join('; ')}`);
    }
    expect(desacuerdos).toEqual([]);
  });
});
