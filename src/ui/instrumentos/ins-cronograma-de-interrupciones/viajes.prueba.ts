import { describe, expect, it } from 'vitest';
import {
  conFuentes,
  fuente,
} from '#dominio/instrumentos/ins-cronograma-de-interrupciones/_pruebas/historias.ts';
import { mesaDelCronograma } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/instrumento.ts';
import { viajes } from './viajes.ts';

const LENTA = fuente('Lenta', { prioridad: 2, dura: 10 });
const URGENTE = fuente('Urgente', { primera: 8 });

describe('las ocho palabras', () => {
  it('viajan mientras se apila o se desapila, y nunca mientras alguien corre', () => {
    const { motor } = mesaDelCronograma;
    let anterior = motor.iniciar(conFuentes([LENTA, URGENTE]));
    const vistos: string[] = [];
    for (let i = 0; i < 12; i += 1) {
      const { estado, sucesos } = motor.reducir(anterior, { tipo: 'seguir' });
      for (const { desde, hacia } of viajes({ sucesos, anterior }))
        vistos.push(`${anterior.fase.tipo}: de ${desde} a ${hacia}`);
      anterior = estado;
    }
    expect(vistos).toEqual([
      'apila: de programa a pila/marco-0',
      'apila: de controlador/fuente-0 a pila/marco-1',
      'desapila: de pila/marco-1 a controlador/fuente-0',
      'desapila: de pila/marco-0 a programa',
    ]);
  });
});
