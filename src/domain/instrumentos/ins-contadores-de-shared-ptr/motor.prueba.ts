import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { cuentasDe, perdida } from './cuentas.ts';
import { mesaDeContadores } from './instrumento.ts';
import { motor } from './motor.ts';

const UNA: Configuracion = { montaje: 'una', pedida: 'junta', vuelta: 'dueno' };
const CICLO: Configuracion = { ...UNA, montaje: 'ciclo' };

const tras = (configuracion: Configuracion, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));

function entera(estado: Estado): { readonly estado: Estado; readonly relato: readonly string[] } {
  let actual = estado;
  const relato: string[] = [];
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    const paso = motor.reducir(actual, accion);
    actual = paso.estado;
    relato.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado: actual, relato };
}

const grabado = (ejemplo: string, paso: string): readonly string[] =>
  z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(JSON.parse(readFileSync(`ejemplos/punteros-inteligentes/${ejemplo}/resultados.json`, 'utf8')))
    .pasos.find(({ id }) => id === paso)
    ?.salida.trimEnd()
    .split('\n') ?? [];

/** Todo lo que puede hacer el lector con los dos nodos, y lo que pasa solo después de cada cosa. */
function todosLosOrdenes(estado: Estado): readonly string[] {
  const acciones = motor.alternativas?.(estado) ?? [];
  if (acciones.length === 0) return [''];
  return acciones.flatMap((accion) => {
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    const dice = sucesos
      .map((suceso) => {
        switch (suceso.tipo) {
          case 'soltado':
            return ` | ${suceso.cual}`;
          case 'destruido':
            return `, muere ${suceso.nodo}`;
          case 'devuelto':
            return `, devuelve ${suceso.nodo}`;
          default:
            return ` ${suceso.tipo}`;
        }
      })
      .join('');
    return todosLosOrdenes(despues).map((resto) => `${dice}${resto}`);
  });
}

describe('las dos cuentas', () => {
  it('son las que hay en el bloque de verdad', () => {
    const lineas: readonly (readonly Accion[])[] = [
      [{ tipo: 'copiar', desde: 'p', a: 'q' }],
      [{ tipo: 'copiar', desde: 'p', a: 'w' }],
      [{ tipo: 'soltar', cual: 'p' }],
      // La última que lo tiene también lo destruye.
      [
        { tipo: 'soltar', cual: 'q' },
        { tipo: 'destruir', cual: 'textura' },
      ],
    ];
    const vistas = lineas.map((_, i) => tras(UNA, ...lineas.slice(0, i + 1).flat()));
    const cuentas = [motor.iniciar(UNA), ...vistas].map((estado) => {
      const { duenos, memoria } = cuentasDe(estado, 'textura');
      return `${duenos} y ${memoria}`;
    });
    expect(cuentas).toEqual(grabado('bloque', 'mirar').map((linea) => linea.slice(-5)));
  });
});

describe('cuándo se devuelve la memoria', () => {
  const mirada = (pedida: Configuracion['pedida']): Estado =>
    tras({ ...UNA, pedida }, { tipo: 'copiar', desde: 'p', a: 'w' });
  const bytes = (relato: readonly string[]): readonly string[] =>
    relato.flatMap((texto) => /[Dd]evuelven? (?:los )?(\d+) bytes/u.exec(texto)?.[1] ?? []);

  it('junta, toda al final, y aparte, los mil bytes al morir', () => {
    expect(bytes(entera(mirada('junta')).relato)).toEqual(['1016']);
    expect(bytes(entera(mirada('aparte')).relato)).toEqual(['1000', '24']);
  });

  it('es lo que se grabó', () => {
    const deQuien = (paso: string): readonly string[] =>
      grabado('contadores-del-instrumento', paso).flatMap(
        (linea) => /devuelve (\d+)/u.exec(linea)?.[1] ?? [],
      );
    expect(deQuien('junta')).toEqual(['1016']);
    expect(deQuien('aparte')).toEqual(['1000', '24']);
  });
});

describe('preguntar', () => {
  it('si alguien la tiene, se consigue un dueño más', () => {
    const estado = tras(UNA, { tipo: 'copiar', desde: 'p', a: 'w' }, { tipo: 'preguntar', con: 'w', a: 'q' });
    expect(cuentasDe(estado, 'textura').duenos).toBe(2);
    expect(estado.respuesta).toBe('sigue');
  });

  it('si ha muerto no se consigue nada, y el bloque sigue para poder contestar', () => {
    const muerta = tras(
      UNA,
      { tipo: 'copiar', desde: 'p', a: 'w' },
      { tipo: 'soltar', cual: 'p' },
      { tipo: 'destruir', cual: 'textura' },
      { tipo: 'preguntar', con: 'w', a: 'q' },
    );
    expect(muerta.respuesta).toBe('nadie');
    expect(cuentasDe(muerta, 'textura')).toEqual({ duenos: 0, observadores: 1, memoria: 1 });
  });
});

describe('el ciclo', () => {
  it('con dos dueños nadie muere, y quedan los 80 bytes que encontró el detector', () => {
    const { estado } = entera(motor.iniciar(CICLO));
    expect(estado.nodos.map(({ vive }) => vive)).toEqual([true, true]);
    expect(perdida(estado)).toBe(80);
    expect(grabado('ciclo', 'fuertes')).toEqual(['fuera del bloque']);
  });

  it('si uno solo mira, caen los dos en el orden en que lo hicieron', () => {
    const { estado, relato } = entera(motor.iniciar({ ...CICLO, vuelta: 'observador' }));
    expect(perdida(estado)).toBe(0);
    const muertes = relato.flatMap((texto) => /^Muere `(\w)`/u.exec(texto)?.[1] ?? []);
    const enElPrograma = grabado('contadores-del-instrumento', 'un-sentido');
    expect(muertes).toEqual(enElPrograma.flatMap((linea) => /^muere (\w)/u.exec(linea)?.[1] ?? []));
    expect(estado.devueltos).toEqual(
      enElPrograma.flatMap((linea) => (linea.includes('devuelve') ? [Number(linea.trim().slice(9))] : [])),
    );
  });

  it('soltado en cualquier orden, muere y se devuelve lo mismo que en el programa', () => {
    const nuestras = (['observador', 'dueno'] as const).flatMap((vuelta) =>
      todosLosOrdenes(motor.iniciar({ ...CICLO, vuelta })).map((orden) => `${vuelta}${orden}`),
    );
    expect(nuestras.toSorted()).toEqual(grabado('contadores-del-instrumento', 'ordenes').toSorted());
  });

  it('soltar uno de los dos miembros antes de irse también lo arregla', () => {
    const { estado } = entera(tras(CICLO, { tipo: 'soltar', cual: 'b-otro' }));
    expect(estado.nodos.some(({ vive }) => vive)).toBe(false);
  });
});

describe('lo que no procede', () => {
  it('no cambia nada y dice por qué', () => {
    const inicio = motor.iniciar(UNA);
    for (const accion of [
      { tipo: 'soltar', cual: 'q' },
      { tipo: 'copiar', desde: 'q', a: 'r' },
      { tipo: 'preguntar', con: 'w', a: 'q' },
      { tipo: 'destruir', cual: 'textura' },
      { tipo: 'devolver', cual: 'textura' },
      { tipo: 'soltar', cual: 'nadie' },
    ] as const) {
      const { estado, sucesos } = motor.reducir(inicio, accion);
      expect(estado).toBe(inicio);
      expect(sucesos).toMatchObject([{ tipo: 'no-procede' }]);
    }
  });
});

describe('las preguntas', () => {
  it('son todas distintas', () => {
    const preguntas = mesaDeContadores.escenarios.flatMap(({ prediccion }) => prediccion?.pregunta ?? []);
    expect(new Set(preguntas).size).toBe(preguntas.length);
  });
});
