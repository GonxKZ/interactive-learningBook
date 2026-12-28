import { describe, expect, it } from 'vitest';
import {
  CAPACIDAD,
  dar,
  haTerminado,
  iniciar,
} from '#dominio/instrumentos/ins-sondeo-o-interrupcion/maquina.ts';
import type { Estado, Estrategia } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/maquina.ts';
import {
  A_LA_VISTA,
  comoEstanLosAvisos,
  enLaBandeja,
  loTienenLosProgramas,
  ocupacionDe,
  porLlegar,
  regla,
} from './cinta.ts';

function historia(estrategia: Estrategia, cada: number): readonly Estado[] {
  const estados = [iniciar({ estrategia, cada })];
  for (let ultimo = estados[0]; ultimo !== undefined && !haTerminado(ultimo);) {
    ultimo = dar(ultimo).estado;
    estados.push(ultimo);
  }
  return estados;
}

const TODAS = ['interrupcion', 'sondeo', 'agrupar', 'mezcla'] as const satisfies readonly Estrategia[];
const partidas = TODAS.flatMap((estrategia) =>
  [3, 4, 8, 64].map((cada) => [estrategia, cada] as const satisfies readonly [Estrategia, number]),
);

describe('lo que viene por el cable', () => {
  it('al empezar se ven los que caben en dieciséis microsegundos', () => {
    expect(porLlegar(iniciar({ estrategia: 'sondeo', cada: 16 }))).toEqual([
      { numero: 1, lejos: 0.25, antes: 0.25 },
      { numero: 2, lejos: 0.5, antes: 0.5 },
      { numero: 3, lejos: 0.75, antes: 0.75 },
      { numero: 4, lejos: 1, antes: 1 },
    ]);
  });

  it.for(partidas)('con %s cada %i, se acercan lo que dura el paso', ([estrategia, cada]) => {
    const estados = historia(estrategia, cada);
    for (const [lugar, estado] of estados.entries()) {
      const anterior = estados[lugar - 1] ?? null;
      const vienen = porLlegar(estado, anterior);
      const pasa = estado.ahora - (anterior ?? estado).ahora;
      for (const { lejos, antes } of vienen) expect((antes - lejos) * A_LA_VISTA).toBeCloseTo(pasa);
      // Los que han llegado en este paso acaban en la tarjeta, y ya no se les ve venir.
      const llegan = vienen.filter(({ lejos }) => lejos <= 0).length;
      expect(llegan).toBe(estado.llegados - (anterior ?? estado).llegados);
    }
  });

  it.for(partidas)(
    'con %s cada %i, cada uno está a su distancia y ninguno ha llegado ya',
    ([estrategia, cada]) => {
      for (const estado of historia(estrategia, cada)) {
        for (const { numero, lejos } of porLlegar(estado)) {
          expect(numero).toBeGreaterThan(estado.llegados);
          expect(estado.ahora + lejos * A_LA_VISTA).toBe(numero * cada);
          expect(lejos).toBeGreaterThan(0);
          expect(lejos).toBeLessThanOrEqual(1);
        }
      }
    },
  );

  it('después del final no viene nadie', () => {
    expect(porLlegar(historia('mezcla', 4).at(-1) ?? iniciar({ estrategia: 'mezcla', cada: 4 }))).toEqual([]);
  });
});

describe('las bandejas', () => {
  const inicio = iniciar({ estrategia: 'interrupcion', cada: 4 });

  it('siempre tienen ocho sitios, y el más viejo va el primero', () => {
    const numeros = enLaBandeja('enElAparato', { ...inicio, enElAparato: [12, 16, 24] }).map(
      (puesto) => puesto?.numero ?? null,
    );
    expect(numeros).toEqual([3, 4, 6, null, null, null, null, null]);
    expect(enLaBandeja('enElNucleo', inicio)).toHaveLength(CAPACIDAD);
  });

  it('un paquete aparece en la tarjeta cuando llega, y en el núcleo cuando acaba de subir', () => {
    const antes: Estado = { ...inicio, ahora: 8, enElAparato: [8] };
    const despues: Estado = { ...inicio, ahora: 16, enElAparato: [12, 16], enElNucleo: [8] };
    expect(enLaBandeja('enElAparato', despues, antes).slice(0, 3)).toEqual([
      { numero: 3, desde: 0.5 },
      { numero: 4, desde: 1 },
      null,
    ]);
    expect(enLaBandeja('enElNucleo', despues, antes)[0]).toEqual({ numero: 2, desde: 0.95 });
    expect(enLaBandeja('enElNucleo', despues, despues)[0]).toEqual({ numero: 2, desde: 0 });
  });
});

describe('la regla del tiempo', () => {
  it.for(partidas)('con %s cada %i, al final los dos se encuentran', ([estrategia, cada]) => {
    const estados = historia(estrategia, cada);
    for (const estado of estados) {
      const [programas, ...delNucleo] = regla(estado);
      const libre = Math.min(...delNucleo.map(({ desde }) => desde));
      expect(programas?.mide ?? 2).toBeLessThanOrEqual(libre);
    }
    const [programas, ...delNucleo] = regla(estados.at(-1) ?? iniciar({ estrategia, cada }));
    expect(programas?.mide).toBeCloseTo(delNucleo.at(-1)?.desde ?? -1);
  });
});

describe('quién tiene el procesador', () => {
  it('al preguntar siempre, los programas no lo tienen nunca', () => {
    const suyos = historia('sondeo', 64).map(ocupacionDe).filter(loTienenLosProgramas);
    expect(suyos).toEqual(['fin']);
  });

  it('al mezclar, el núcleo se lo cede después de su cupo', () => {
    expect(historia('mezcla', 4).map(ocupacionDe)).toContain('ceder');
    expect(historia('interrupcion', 4).map(ocupacionDe)).not.toContain('ceder');
  });

  it('la campana calla mientras se pregunta, y está quitada si solo se pregunta', () => {
    const vistos = (estrategia: Estrategia) => new Set(historia(estrategia, 4).map(comoEstanLosAvisos));
    expect(vistos('sondeo')).toEqual(new Set(['apagados']));
    expect(vistos('interrupcion')).toEqual(new Set(['encendidos', 'avisa']));
    expect(vistos('mezcla')).toEqual(new Set(['encendidos', 'avisa', 'callados']));
  });
});
