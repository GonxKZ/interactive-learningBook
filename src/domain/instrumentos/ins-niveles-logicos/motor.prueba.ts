import { describe, expect, it } from 'vitest';
import { CABLE_LARGO, ERRORES_EN_MIL } from './instrumento.ts';
import { cuantasBien, motor, recibido, type Accion, type Configuracion, type Estado } from './motor.ts';

const CON: Configuracion = {
  niveles: 2,
  puertas: true,
  ruido: 400,
  tramos: 12,
  mensaje: [0, 1, 0, 0, 0, 0, 0, 1],
  semilla: 7,
};

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

function llegar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('el viaje por el cable', () => {
  it('con una puerta al final de cada tramo, el ruido que cabe en el margen no llega nunca', () => {
    for (let semilla = 0; semilla < 200; semilla += 1)
      expect(recibido(llegar({ ...CON, semilla }))).toEqual(CON.mensaje);
  });

  it('en mil ruidos distintos falla sin puertas las veces que dice la escena, y con ellas ninguna', () => {
    const fallan = (puertas: boolean): number =>
      Array.from({ length: 1000 }, (_, semilla) => llegar({ ...CABLE_LARGO, puertas, semilla })).filter(
        (estado) => cuantasBien(estado) < estado.mensaje.length,
      ).length;
    expect(fallan(false)).toBe(ERRORES_EN_MIL);
    expect(fallan(true)).toBe(0);
  });

  it('guarda la tensión que había al final de cada tramo, antes de que la puerta la arregle', () => {
    const estado = hacer(motor.iniciar({ ...CON, mensaje: [1] }), { tipo: 'tramo' });
    expect(estado.recorrido).toHaveLength(2);
    expect(estado.recorrido[0]).toEqual([{ llega: 2400, sale: 2400 }]);
    const [muestra] = estado.recorrido[1] ?? [];
    expect(muestra?.sale).toBe(2400);
    expect(Math.abs((muestra?.llega ?? 0) - 2400)).toBeLessThanOrEqual(400);
  });

  it('la tensión no se sale nunca de la alimentación', () => {
    const estado = llegar({ ...CON, puertas: false, ruido: 1500 });
    for (const { llega } of estado.recorrido.flat()) {
      expect(llega).toBeGreaterThanOrEqual(0);
      expect(llega).toBeLessThanOrEqual(3300);
    }
  });

  it('sin ruido todo llega como salió', () => {
    expect(recibido(llegar({ ...CON, ruido: 0, puertas: false }))).toEqual(CON.mensaje);
  });
});

describe('lo que puede tocar el lector', () => {
  const estado = motor.iniciar(CON);

  it('cambia el ruido de los tramos que quedan', () => {
    const cambiado = hacer(estado, { tipo: 'ruido', mv: 900 });
    expect(cambiado).toMatchObject({ ruido: 900, peorRuido: 900 });
    expect(hacer(cambiado, { tipo: 'ruido', mv: 100 })).toMatchObject({ ruido: 100, peorRuido: 900 });
  });

  it.each<readonly [Accion, string]>([
    [{ tipo: 'ruido', mv: 400 }, 'El ruido ya es de 0,4 V por tramo.'],
    [{ tipo: 'ruido', mv: -1 }, 'El ruido va de 0 V a 1,5 V por tramo.'],
    [{ tipo: 'puertas', hay: true }, 'Ya hay una puerta al final de cada tramo.'],
  ])('rechaza %j', (accion, motivo) => {
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(contar(estado, accion)).toBe(motivo);
  });

  it('cuando el mensaje ha llegado, no quedan tramos', () => {
    const final = llegar(CON);
    expect(contar(final, { tipo: 'tramo' })).toBe('El mensaje ya ha llegado al final del cable.');
    expect(hacer(final, { tipo: 'ruido', mv: 100 })).toBe(final);
  });
});

describe('contar', () => {
  it('dice cuántas cifras se leen bien después de cada tramo', () => {
    expect(contar(motor.iniciar(CON), { tipo: 'tramo' })).toBe(
      'El mensaje cruza el tramo 1 de 12. Las 8 cifras se siguen leyendo bien, y la puerta del final las vuelve a escribir limpias.',
    );
  });

  it('una puerta no nota el error: escribe limpia la cifra equivocada', () => {
    const uno = motor.iniciar({ ...CON, niveles: 10, mensaje: [1, 9, 3, 8, 1, 9, 4, 8], semilla: 1939 });
    expect(contar(uno, { tipo: 'tramo' })).toMatch(
      /^El mensaje cruza el tramo 1 de 12\. De las 8 cifras (se leen bien \d|se lee bien 1|no se lee bien ninguna)\. La puerta del final no lo nota y escribe todas con su tensión entera\.$/u,
    );
  });

  it('cada cifra dice qué tensión trae y qué se lee', () => {
    const estado = motor.iniciar({ ...CON, puertas: false });
    expect(motor.examinar(estado, 'cifra-2')).toMatchObject({
      nombre: 'Cifra 2',
      valor: '2,4 V, se lee un 1',
    });
    expect(motor.examinar(estado, 'cifra-9')).toBeNull();
    expect(motor.examinar(estado, 'receptor')?.valor).toBe('0 1 0 0 0 0 0 1');
  });
});
