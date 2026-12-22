import { describe, expect, it } from 'vitest';
import { cuentaDelGrupo, cuentasDe, disponible, ocupada } from './cuentas.ts';
import { mesaDeQueNumeroMirar } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeQueNumeroMirar;

const pasosDe = (id: string): readonly Estado[] => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena ${id}`);
  const estados = [motor.iniciar(escena.configuracion)];
  for (;;) {
    const ultimo = estados.at(-1);
    const accion: Accion | null = ultimo === undefined ? null : motor.siguiente(ultimo);
    if (ultimo === undefined || accion === null) return estados;
    estados.push(motor.reducir(ultimo, accion).estado);
  }
};

describe('las escenas enseñan lo que prometen', () => {
  it('cerrar tres copias casi no libera nada, y la cuarta se lleva la tabla', () => {
    const quedan = pasosDe('cerrar-una-a-una').map(disponible);
    const diferencias = quedan.slice(1).map((ahora, paso) => ahora - (quedan[paso] ?? 0));
    expect(diferencias).toEqual([4, 4, 4, 104]);
  });

  it('dos copias que escriben en los mismos tres trozos gastan 60 MiB más', () => {
    const pasos = pasosDe('escribir-lo-compartido');
    const [primero, ultimo] = [pasos[0], pasos.at(-1)];
    if (primero === undefined || ultimo === undefined) throw new Error('la escena no tiene pasos');
    expect([ocupada(primero), ocupada(ultimo)]).toEqual([116, 176]);
    expect(cuentasDe(ultimo, 2)).toEqual(cuentasDe(ultimo, 3));
    expect(cuentasDe(ultimo, 2)?.residente).toBe(cuentasDe(ultimo, 1)?.residente);
  });

  it('caben trece, aunque la residente de cada una haga pensar en dos', () => {
    const ultimo = pasosDe('cuantas-caben').at(-1);
    expect(ultimo?.procesos).toHaveLength(13);
    expect(ultimo?.maximo).toBe(256);
  });

  it('un grupo lleno de archivos todavía tiene sitio para otra copia', () => {
    const pasos = pasosDe('el-grupo-esta-lleno');
    const lleno = pasos.at(-2);
    const ultimo = pasos.at(-1);
    if (lleno === undefined || ultimo === undefined) throw new Error('la escena no tiene pasos');
    expect(cuentaDelGrupo(lleno)).toBe(256);
    expect(ultimo.procesos.length).toBe(lleno.procesos.length + 1);
    expect(cuentaDelGrupo(ultimo)).toBe(256);
  });

  it('en la libre, cincuenta copias gastan 300 MiB', () => {
    let estado = pasosDe('libre').at(0);
    if (estado === undefined) throw new Error('la escena no tiene pasos');
    while (estado.procesos.length < 50) estado = motor.reducir(estado, { tipo: 'abrir' }).estado;
    expect(ocupada(estado)).toBe(300);
  });
});
