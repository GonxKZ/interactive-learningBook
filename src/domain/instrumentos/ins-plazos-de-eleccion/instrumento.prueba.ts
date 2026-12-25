import { describe, expect, it } from 'vitest';
import { mesaDeLosPlazos } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';
import { haAcabado, quienManda } from './elecciones.ts';

const { motor, escenarios } = mesaDeLosPlazos;

const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const SIGUE: Accion = { tipo: 'sigue' };
const deLaEscena = (id: string): Configuracion => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return escena.configuracion;
};

describe('las historias', () => {
  it('con cinco milisegundos se presentan las cuatro, y ninguna gana', () => {
    const { textos } = hacer(deLaEscena('cinco-milisegundos'), SIGUE, SIGUE, SIGUE);
    expect(textos[2]).toMatch(
      /^En el mandato 4 se presentan S\d, S\d, S\d y S\d\. Cada una se ha votado a sí misma y no gana nadie\.$/u,
    );
  });

  it('con ciento cincuenta gana la primera', () => {
    const { textos, estado } = hacer(deLaEscena('ciento-cincuenta'), SIGUE);
    expect(textos).toEqual([
      expect.stringMatching(
        /^En el mandato 2 se presenta S\d y gana antes de que se canse otra\. Han sido \d+\u00A0ms sin líder\.$/u,
      ),
    ]);
    expect(motor.siguiente(estado)).toBeNull();
    const [suceso] = motor.reducir(estado, SIGUE).sucesos;
    expect(suceso?.tipo).toBe('ya-hay');
  });

  it('hay una en la que se reparten dos y dos', () => {
    const { estado } = hacer(deLaEscena('dos-y-dos'), SIGUE, SIGUE, SIGUE);
    expect(estado.eleccion.mandatos.at(-1)?.candidatas.map(({ votos }) => votos)).toEqual([2, 2]);
  });

  it('todas menos la que no tiene azar acaban con líder', () => {
    for (const { id, configuracion, horizonte } of escenarios) {
      const { estado } = hacer(configuracion, ...Array.from({ length: horizonte }, () => SIGUE));
      expect([id, haAcabado(estado.eleccion)]).toEqual([id, id !== 'sin-azar']);
    }
  });
});

describe('lo que se puede cambiar', () => {
  it('al cambiar el margen empieza otra elección, y se ve su primer mandato', () => {
    const { estado, textos } = hacer(deLaEscena('cinco-milisegundos'), SIGUE, SIGUE, {
      tipo: 'margen',
      margen: 150,
    });
    expect(estado.eleccion.margen).toBe(150);
    expect(estado.eleccion.mandatos).toHaveLength(1);
    expect(textos.at(-1)).toMatch(/^Con plazos de 150 a 300\u00A0ms\. En el mandato 2 /u);
  });

  it('con otros plazos, el margen es el mismo y la historia no', () => {
    const inicial = deLaEscena('ciento-cincuenta');
    const una = hacer(inicial, SIGUE).estado.eleccion;
    const otra = hacer(inicial, SIGUE, { tipo: 'otra' }).estado.eleccion;
    expect(otra.margen).toBe(una.margen);
    expect(otra.ahora).not.toBe(una.ahora);
  });

  it('las casillas dicen lo que salió en el capítulo', () => {
    const estado = motor.iniciar(deLaEscena('sin-azar'));
    expect(motor.examinar(estado, 'margen/5')?.valor).toBe('1665\u00A0ms');
    expect(motor.examinar(estado, 'margen/0')?.valor).toBe('más de 10\u00A0s');
  });
});

describe('lo que se puede mirar', () => {
  it('quien vota dice a quién, y quien gana, que manda', () => {
    const { estado } = hacer(deLaEscena('ciento-cincuenta'), SIGUE);
    const quien = quienManda(estado.eleccion);
    if (quien === null) throw new Error('No ha ganado nadie');
    expect(motor.examinar(estado, quien)?.valor).toBe('líder, con 3 votos');
    const votantes = ['s2', 's3', 's4', 's5'].filter((id) =>
      motor.examinar(estado, id)?.relaciones.some(({ hacia }) => hacia === quien),
    );
    expect(votantes.length).toBeGreaterThanOrEqual(2);
    expect(motor.examinar(estado, 'lider')?.relaciones[0]?.hacia).toBe(quien);
  });
});
