import { readFileSync } from 'node:fs';
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { huecosDe, mostrarValor, preparar } from '#dominio/lenguaje-l/index.ts';
import { mesaDeLaMaquinaDeL } from './instrumento.ts';

const { motor, escenarios } = mesaDeLaMaquinaDeL;

probarAccionesDelLector(
  mesaDeLaMaquinaDeL,
  fc.constantFrom('paso' as const, 'linea' as const, 'volver' as const, 'final' as const),
);

type Estado = ReturnType<typeof motor.iniciar>;

/** Todos los estados de un programa, el primero incluido. */
function recorrer(fuente: string): readonly Estado[] {
  const estados = [motor.iniciar({ fuente })];
  for (let estado = estados[0]; estado !== undefined;) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
    estados.push(estado);
  }
  return estados;
}

const salidaDe = (estados: readonly Estado[]): readonly string[] => estados.at(-1)?.escrito ?? [];

/** Los valores que ha dejado una operación y que esperan a otra. */
function dePaso({ fuente, nucleo }: Estado): number {
  const { preparado } = preparar(fuente);
  if (preparado === null) return 0;
  return huecosDe(nucleo, preparado).filter(({ variable, esFuncion }) => variable === undefined && !esFuncion)
    .length;
}

const escena = (id: string) => {
  const una = escenarios.find((otra) => otra.id === id);
  if (una === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return una;
};
const ejemplo = (nombre: string): string => readFileSync(`ejemplos/maquina-virtual/de-l/${nombre}`, 'utf8');

/** El estado de una escena en uno de sus pasos. */
function enElPaso(id: string, paso: number): Estado {
  const { configuracion, preparacion = [] } = escena(id);
  let estado = motor.iniciar(configuracion);
  for (const accion of [...preparacion, ...Array.from({ length: paso }, () => 'paso' as const)])
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

describe('un-bucle', () => {
  const { fuente } = escena('un-bucle').configuracion;

  it('escribe la suma de los tres cuadrados', () => {
    expect(salidaDe(recorrer(fuente))).toEqual(['5']);
  });

  it('con la multiplicación delante espera un valor menos', () => {
    const cambiado = fuente.replace('s = s + i * i;', 's = i * i + s;');
    expect(cambiado).not.toBe(fuente);
    expect(Math.max(...recorrer(fuente).map(dePaso))).toBe(3);
    expect(Math.max(...recorrer(cambiado).map(dePaso))).toBe(2);
    expect(salidaDe(recorrer(cambiado))).toEqual(['5']);
  });
});

describe('una-variable-que-se-muda', () => {
  it('es el programa del capítulo', () => {
    expect(escena('una-variable-que-se-muda').configuracion.fuente).toBe(ejemplo('escapa.l'));
  });

  it('en el DEVUELVE de `busca` la celda se queda con el 8 y sus lugares desaparecen', () => {
    const [antes, despues] = [
      enElPaso('una-variable-que-se-muda', 13),
      enElPaso('una-variable-que-se-muda', 14),
    ];
    expect(motor.describir('paso', antes)).toBe('Ejecutar `DEVUELVE`');
    expect(antes.nucleo.celdas).toEqual([{ clase: 'abierta', lugar: 5 }]);
    expect(despues.nucleo.celdas).toEqual([{ clase: 'cerrada', valor: 8n }]);
    expect([antes, despues].map(({ nucleo }) => nucleo.marcos.length)).toEqual([2, 1]);
    expect([antes, despues].map(({ nucleo }) => nucleo.pila.length)).toEqual([7, 2]);
  });

  it('llega al final dentro de su tira', () => {
    const ultimo = enElPaso('una-variable-que-se-muda', escena('una-variable-que-se-muda').horizonte);
    expect(motor.siguiente(ultimo)).toBeNull();
    expect(ultimo.escrito).toEqual(['8']);
  });
});

describe('dos-que-comparten', () => {
  it('es el programa del capítulo', () => {
    expect(escena('dos-que-comparten').configuracion.fuente).toBe(ejemplo('comparte.l'));
  });

  it('con la solución del ejercicio, las dos funciones comparten una celda cerrada', () => {
    const estados = recorrer(ejemplo('par.l'));
    const cerradas = estados.map(({ nucleo: { celdas } }) =>
      celdas.map((celda) => (celda.clase === 'cerrada' ? mostrarValor(celda.valor) : 'abierta')).join(),
    );
    expect(cerradas.filter((una, lugar) => una !== cerradas[lugar - 1])).toEqual([
      '',
      'abierta',
      '0',
      '1',
      '',
    ]);
    expect(salidaDe(estados)).toEqual(['1']);
  });
});
