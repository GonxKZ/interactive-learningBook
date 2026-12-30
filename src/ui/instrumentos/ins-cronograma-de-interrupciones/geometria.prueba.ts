import { describe, expect, it } from 'vitest';
import {
  conFuentes,
  correr,
  fuente,
} from '#dominio/instrumentos/ins-cronograma-de-interrupciones/_pruebas/historias.ts';
import { iniciar, reducir } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/cronograma.ts';
import type { Estado } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/cronograma.ts';
import { mesaDelCronograma } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/instrumento.ts';
import {
  cuantosMarcos,
  deLaFuente,
  delPrograma,
  delProcesador,
  deMasAMenosUrgente,
  deQuienEsCadaMarco,
  esperasDe,
  MARGEN,
  numerados,
  principio,
  seEstaLlenando,
  VENTANA,
} from './geometria.ts';

const LENTA = fuente('Lenta', { prioridad: 2, dura: 10 });
const URGENTE = fuente('Urgente', { primera: 8 });
const enTrechos = (trechos: readonly { readonly desde: number; readonly hasta: number }[]) =>
  trechos.map(({ desde, hasta }) => `${desde}-${hasta}`).join(' ');

const historiaDe = (configuracion: Estado | null, pasos: number): readonly Estado[] => {
  const estados: Estado[] = configuracion === null ? [] : [configuracion];
  for (let i = 0; i < pasos; i += 1) {
    const ultimo = estados.at(-1);
    if (ultimo !== undefined) estados.push(reducir(ultimo, { tipo: 'seguir' }).estado);
  }
  return estados;
};

describe('el papel', () => {
  it('no corre hasta que la historia llega al margen, y después deja siempre el mismo', () => {
    expect([0, VENTANA - MARGEN, VENTANA - MARGEN + 1, 100].map(principio)).toEqual([0, 0, 1, 65]);
  });

  it('numera las decenas que se ven, también las de antes de correr', () => {
    expect(numerados(0, 0)).toEqual([0, 10, 20, 30]);
    expect(numerados(30, 47)).toEqual([0, 10, 20, 30, 40]);
    expect(numerados(100, 100)).toEqual([70, 80, 90, 100]);
  });
});

describe('las calles', () => {
  it('van de la más urgente a la menos, y a igual prioridad, por la lista', () => {
    const { estado } = correr(conFuentes([LENTA, URGENTE, fuente('Otra')]), 0);
    expect(deMasAMenosUrgente(estado)).toEqual([1, 2, 0]);
  });

  it('la del programa está a medias cuando no corre', () => {
    const { estado } = correr(conFuentes([fuente('A')], { seccion: { desde: 1, dura: 3 } }));
    const { bloques, aMedias } = delPrograma(estado);
    expect(bloques.map(({ hace }) => hace)).toEqual(['programa', 'cerrado']);
    expect(enTrechos(aMedias)).toBe('4-15');
  });

  it('la de un manejador interrumpido tiene dos bloques y un hueco', () => {
    const { estado } = correr(conFuentes([LENTA, URGENTE]));
    expect(enTrechos(deLaFuente(estado, 0).bloques)).toBe('6-8 19-27');
    expect(enTrechos(deLaFuente(estado, 0).aMedias)).toBe('8-19');
    expect(deLaFuente(estado, 1).aMedias).toEqual([]);
  });

  it('mientras sigue interrumpido, el hueco llega hasta ahora', () => {
    const { estado } = correr(conFuentes([LENTA, URGENTE]), 4);
    expect(enTrechos(deLaFuente(estado, 0).aMedias)).toBe(`8-${estado.ahora}`);
  });

  it('entre dos visitas distintas del mismo manejador no hay hueco', () => {
    const { estado } = correr(conFuentes([fuente('A', { cada: 20 })]), 9);
    expect(enTrechos(deLaFuente(estado, 0).bloques)).toBe('6-9 26-29');
    expect(deLaFuente(estado, 0).aMedias).toEqual([]);
  });

  it('sin encadenar, una urgente puede parar a otra que no ha corrido ni una unidad', () => {
    const { estado } = correr(conFuentes([LENTA, fuente('Urgente', { primera: 4 })], { ahorra: false }), 5);
    const [entra] = estado.fuentes[0]?.peticiones ?? [];
    expect(entra?.entra).toBe(6);
    expect(enTrechos(deLaFuente(estado, 0).aMedias)).toBe(`6-${estado.ahora}`);
  });

  it('lo que espera una fuente con su propio manejador dentro va aparte de lo que espera después', () => {
    const { estado } = correr(conFuentes([fuente('A', { dura: 10, cada: 9 })]), 6);
    const enLetra = esperasDe(estado, 0).map(
      ({ desde, hasta, conElSuyoDentro }) => `${desde}-${hasta}${conElSuyoDentro ? ' dentro' : ''}`,
    );
    expect(enTrechos(deLaFuente(estado, 0).bloques)).toBe('6-16 18-20');
    expect(enLetra).toEqual(['2-6', '11-16 dentro', '16-18']);
  });

  it('también es suyo el rato que su manejador pasa a medias', () => {
    let { estado } = correr(conFuentes([LENTA, URGENTE]), 4);
    estado = reducir(estado, { tipo: 'pedir', fuente: 0 }).estado;
    const pide = estado.ahora;
    for (let i = 0; i < 3; i += 1) ({ estado } = reducir(estado, { tipo: 'seguir' }));
    expect(enTrechos(esperasDe(estado, 0).filter(({ conElSuyoDentro }) => conElSuyoDentro))).toBe(
      `${pide}-27`,
    );
  });

  it.each(
    mesaDelCronograma.escenarios.map(({ id, configuracion, horizonte }) => ({
      id,
      configuracion,
      horizonte,
    })),
  )('en «$id», las esperas suman lo que se ha esperado y no se repiten', ({ configuracion, horizonte }) => {
    for (const estado of historiaDe(iniciar(configuracion), horizonte))
      for (const [i, { peticiones }] of estado.fuentes.entries()) {
        const esperado = peticiones
          .filter(({ perdida }) => !perdida)
          .reduce((suma, { desde, entra }) => suma + (entra ?? estado.ahora) - desde, 0);
        const esperas = esperasDe(estado, i);
        expect(esperas.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0)).toBe(esperado);
        expect(new Set(esperas.map(({ desde }) => desde)).size).toBe(esperas.length);
      }
  });

  it('la del procesador enseña lo que tarda en cambiar', () => {
    const { estado } = correr(conFuentes([fuente('A'), fuente('B')]));
    expect(delProcesador(estado).map(({ hace }) => hace)).toEqual(['apila', 'encadena', 'desapila']);
  });

  it.each(
    mesaDelCronograma.escenarios.map(({ id, configuracion, horizonte }) => ({
      id,
      configuracion,
      horizonte,
    })),
  )('en «$id», las calles cubren todo el tiempo sin pisarse', ({ configuracion, horizonte }) => {
    for (const estado of historiaDe(iniciar(configuracion), horizonte)) {
      const todos = [
        ...delPrograma(estado).bloques,
        ...delProcesador(estado),
        ...estado.fuentes.flatMap((_, i) => deLaFuente(estado, i).bloques),
      ];
      expect(todos.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0)).toBe(estado.ahora);
    }
  });
});

describe('la pila', () => {
  it('tiene los marcos que dice el motor', () => {
    for (const { configuracion, horizonte } of mesaDelCronograma.escenarios)
      for (const estado of historiaDe(iniciar(configuracion), horizonte)) {
        const partes = mesaDelCronograma.motor.examinar(estado, 'pila')?.partes ?? [];
        expect(cuantosMarcos(estado)).toBe(partes.length);
        expect(deQuienEsCadaMarco(estado)).toHaveLength(partes.length);
      }
  });

  it('mientras se apila, el marco de arriba espera sus palabras', () => {
    const { estado } = correr(conFuentes([LENTA, URGENTE]), 1);
    expect([estado.fase.tipo, seEstaLlenando(estado)]).toEqual(['apila', 0]);
    expect(seEstaLlenando(reducir(estado, { tipo: 'seguir' }).estado)).toBeNull();
  });

  it('el de abajo es del programa y encima va el del manejador interrumpido', () => {
    const { estado } = correr(conFuentes([LENTA, URGENTE]), 4);
    expect(deQuienEsCadaMarco(estado)).toEqual([null, 0]);
  });
});
