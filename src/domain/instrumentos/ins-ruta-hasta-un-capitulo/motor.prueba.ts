import { describe, expect, it } from 'vitest';
import volumen1 from '#contenido/plan/volumen-1.ts';
import volumen3 from '#contenido/plan/volumen-3.ts';
import { CAPITULOS } from './capitulos.ts';
import { mesaDeRutas } from './instrumento.ts';
import { enOrden, motor } from './motor.ts';
import type { Configuracion } from './motor.ts';

const recorrer = (configuracion: Configuracion) => {
  let estado = motor.iniciar(configuracion);
  let pasos = 0;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
    pasos += 1;
  }
  return { estado, pasos };
};
const rutaDe = (destino: string, leidos: readonly string[] = []): readonly string[] =>
  enOrden(recorrer({ destino, leidos }).estado.ruta);

describe('los capítulos', () => {
  it('son los del plan, con los mismos números y títulos y pidiendo lo mismo', () => {
    const plan = [volumen1, volumen3].flatMap(({ numero: volumen, capitulos }) =>
      capitulos.map(({ id, titulo, prerrequisitos }, lugar) => ({
        id,
        volumen,
        numero: lugar + 1,
        titulo,
        antes: prerrequisitos,
      })),
    );
    const estan = new Set(CAPITULOS.map(({ id }) => id));
    expect(CAPITULOS).toEqual(plan.filter(({ id, volumen }) => volumen === 3 || estan.has(id)));
    expect(CAPITULOS.every(({ antes }) => antes.every((id) => estan.has(id)))).toBe(true);
  });
});

describe('la ruta', () => {
  it('va del primer capítulo del libro al que pide el destino', () => {
    const ruta = rutaDe('enlazador');
    expect([ruta.length, ruta[0], ruta.at(-1)]).toEqual([27, 'que-es-calcular', 'archivos-objeto']);
  });

  it('no pasa de lo que ya se ha leído', () => {
    expect(rutaDe('enlazador', ['bajar-a-llvm', 'compilar-un-programa-en-c', 'llamadas-y-pila'])).toEqual(
      rutaDe('enlazador', ['compilar-un-programa-en-c', 'bajar-a-llvm', 'llamadas-y-pila']),
    );
    const { estado } = motor.reducir(motor.iniciar({ destino: 'enlazador', leidos: [] }), {
      tipo: 'ya-leido',
      capitulo: 'archivos-objeto',
    });
    expect(recorrer(estado).estado.ruta).toEqual([]);
  });

  it('se toca con el número que lleva en el libro', () => {
    const { estado } = recorrer({ destino: 'enlazador', leidos: [] });
    expect(motor.examinar(estado, 'ruta/isa-y-microarquitectura')?.explicacion).toMatch(
      /^Es el capítulo 1·13\. /u,
    );
  });

  it('está vacía si el capítulo no pide nada', () => {
    expect(rutaDe('rutas-y-especialidades')).toEqual([]);
  });

  it('se calcula en tantos pasos como capítulos tiene, y uno más', () => {
    for (const { configuracion, comparar, horizonte } of mesaDeRutas.escenarios)
      for (const una of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])]) {
        const { estado, pasos } = recorrer(una);
        expect(pasos).toBe(estado.ruta.length + 1);
        expect(pasos).toBeLessThanOrEqual(horizonte);
      }
  });
});

describe('cambiar de idea', () => {
  it('a otro destino se vuelve a empezar', () => {
    const { estado } = recorrer({ destino: 'enlazador', leidos: [] });
    const paso = motor.reducir(estado, { tipo: 'va-a', capitulo: 'gramaticas' });
    expect([paso.estado.destino, paso.estado.ruta, paso.estado.pendientes]).toEqual([
      'gramaticas',
      [],
      ['gramaticas'],
    ]);
  });

  it('un capítulo que no existe, el mismo destino o uno leído no cambian nada', () => {
    const estado = motor.iniciar({ destino: 'enlazador', leidos: ['lisp'] });
    for (const capitulo of ['no-existe', 'enlazador', 'lisp'])
      for (const tipo of ['va-a', 'ya-leido'] as const)
        expect(motor.reducir(estado, { tipo, capitulo }).estado).toBe(estado);
  });
});
