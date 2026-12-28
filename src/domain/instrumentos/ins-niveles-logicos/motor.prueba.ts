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

describe('en la zona en la que nadie promete nada', () => {
  it('una puerta puede escribir un 0 o un 1, y ninguna otra cosa', () => {
    const salidas = new Set<number>();
    for (let semilla = 0; semilla < 400; semilla += 1) {
      const estado = hacer(motor.iniciar({ ...CON, ruido: 1500, mensaje: [1], semilla }), { tipo: 'tramo' });
      const [muestra] = estado.recorrido[1] ?? [];
      if (muestra !== undefined && recibido(estado)[0] === null) salidas.add(muestra.sale);
    }
    expect([...salidas].sort((a, b) => a - b)).toEqual([400, 2400]);
  });
});

/** Un mensaje que ha cruzado un tramo y ha llegado con esas tensiones. */
const conLlegadas = (mensaje: readonly number[], ...llegan: readonly number[]): Estado => {
  const estado = motor.iniciar({ ...CON, puertas: false, mensaje });
  return { ...estado, recorrido: [...estado.recorrido, llegan.map((llega) => ({ llega, sale: llega }))] };
};

describe('lo que se lee al tocar cada pieza', () => {
  it.each([
    [2000, '2 V, se lee un 1', 'Salió un 1 con 2,4 V, y el ruido no ha bastado para que se lea otra cosa.'],
    [
      1600,
      '1,6 V, no se puede leer',
      'Salió un 1 y ha caído entre 1,3 V y 2 V, donde el fabricante no promete qué lee la puerta.',
    ],
    [
      700,
      '0,7 V, se lee un 0',
      'Salió un 1, y el ruido la ha llevado hasta la zona del 0. Quien la lea a partir de aquí no puede saberlo.',
    ],
  ])('una cifra que llega con %i mV', (llega, valor, explicacion) => {
    expect(motor.examinar(conLlegadas([1], llega), 'cifra-1')).toEqual({
      id: 'cifra-1',
      padre: null,
      nombre: 'Cifra 1',
      valor,
      explicacion,
      partes: [],
      relaciones: [],
    });
  });

  it('un tramo cruzado dice el desvío más grande, hacia arriba o hacia abajo', () => {
    const estado = conLlegadas([1, 0, 1], 2500, 0, 2300);
    expect(motor.examinar(estado, 'tramo-1')).toEqual({
      id: 'tramo-1',
      padre: 'cable',
      nombre: 'Tramo 1',
      valor: 'cruzado, con un desvío de hasta 0,4 V',
      explicacion: 'Un trozo de cable. Lo que entra por un lado sale por el otro con el ruido añadido.',
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'tramo-2',
          explicacion: 'Le pasa las cifras con todo el ruido que lleven encima.',
        },
      ],
    });
    expect(motor.examinar(estado, 'tramo-2')?.valor).toBe('por cruzar');
  });

  it('el último tramo da al receptor', () => {
    const estado = motor.iniciar(CON);
    expect(motor.examinar(estado, 'tramo-12')?.relaciones).toEqual([
      {
        tipo: 'alimenta',
        hacia: 'receptor',
        explicacion: 'La puerta del final le pasa las cifras ya limpias.',
      },
    ]);
  });

  it('el emisor escribe el mensaje en el primer tramo', () => {
    expect(motor.examinar(motor.iniciar(CON), 'emisor')).toEqual({
      id: 'emisor',
      padre: null,
      nombre: 'Emisor',
      valor: '0 1 0 0 0 0 0 1',
      explicacion: 'Escribe cada cifra con una de 2 tensiones distintas.',
      partes: [],
      relaciones: [
        { tipo: 'alimenta', hacia: 'tramo-1', explicacion: 'Las cifras del mensaje, una detrás de otra.' },
      ],
    });
  });

  it('el cable dice cuánto se ha cruzado y cuánto ruido hay', () => {
    const estado = hacer(motor.iniciar({ ...CON, tramos: 3 }), { tipo: 'tramo' });
    expect(motor.examinar(estado, 'cable')).toEqual({
      id: 'cable',
      padre: null,
      nombre: 'Cable',
      valor: '1 de 3 tramos cruzados, y los demás con una puerta al final',
      explicacion: 'En cada tramo, a cada cifra se le suman o se le quitan hasta 0,4 V al azar.',
      partes: ['tramo-1', 'tramo-2', 'tramo-3'],
      relaciones: [],
    });
  });

  it('el cable dice si a los tramos que quedan les falta la puerta, y al final no queda ninguno', () => {
    const sin = hacer(motor.iniciar({ ...CON, tramos: 2 }), { tipo: 'puertas', hay: false });
    expect(motor.examinar(sin, 'cable')?.valor).toBe('0 de 2 tramos cruzados, y los demás sin puerta');
    const fin = hacer(sin, { tipo: 'tramo' }, { tipo: 'tramo' });
    expect(motor.examinar(fin, 'cable')?.valor).toBe('2 de 2 tramos cruzados');
  });

  it('el receptor pone una x donde no se puede leer', () => {
    expect(motor.examinar(conLlegadas([1, 1, 0], 2400, 1600, 400), 'receptor')).toEqual({
      id: 'receptor',
      padre: null,
      nombre: 'Receptor',
      valor: '1 x 0',
      explicacion: 'Lo que leería quien recogiera el mensaje aquí. Coinciden 2 de 3 cifras.',
      partes: [],
      relaciones: [],
    });
  });

  it('se pueden tocar los dos extremos, el cable y cada cifra', () => {
    expect(motor.piezas(motor.iniciar({ ...CON, mensaje: [1, 0] }))).toEqual([
      'emisor',
      'cable',
      'cifra-1',
      'cifra-2',
      'receptor',
    ]);
  });

  it.each(['tramo-0', 'tramo-13', 'cifra-0', 'otro-tramo-1', 'tramo-1b', 'nada'])('%s no está', (id) => {
    expect(motor.examinar(motor.iniciar(CON), id)).toBeNull();
  });
});

describe('las cuentas de lo que se lee bien', () => {
  const cruza = (bien: number, puertas: boolean): string =>
    motor.narrar({ tipo: 'cruza', tramo: 3, tramos: 12, bien, total: 8, puertas, piezas: ['tramo-3'] }).texto;

  it.each([
    [0, false, 'De las 8 cifras no se lee bien ninguna.'],
    [1, false, 'De las 8 cifras se lee bien 1.'],
    [5, false, 'De las 8 cifras se leen bien 5.'],
    [8, false, 'Las 8 cifras se siguen leyendo bien.'],
    [
      5,
      true,
      'De las 8 cifras se leen bien 5. La puerta del final no lo nota y escribe todas con su tensión entera.',
    ],
  ])('%i de 8, con puertas %s', (bien, puertas, texto) => {
    expect(cruza(bien, puertas)).toBe(`El mensaje cruza el tramo 3 de 12. ${texto}`);
  });

  it.each<readonly [Accion, string, string]>([
    [
      { tipo: 'ruido', mv: 900 },
      'Pone el ruido en 0,9 V por tramo',
      'En los tramos que quedan, el ruido puede sumar o quitar hasta 0,9 V.',
    ],
    [
      { tipo: 'puertas', hay: false },
      'Quita las puertas del cable',
      'Se quitan las puertas: lo que llegue al final de un tramo entra tal cual en el siguiente.',
    ],
  ])('%j se anuncia y se cuenta', (accion, anuncio, texto) => {
    const estado = motor.iniciar(CON);
    expect(motor.describir(accion, estado)).toBe(anuncio);
    expect(contar(estado, accion)).toBe(texto);
  });

  it('las puertas se pueden volver a poner, pero no quitar dos veces', () => {
    const sin = hacer(motor.iniciar(CON), { tipo: 'puertas', hay: false });
    expect(sin.puertas).toBe(false);
    expect(contar(sin, { tipo: 'puertas', hay: false })).toBe('Ya no hay ninguna puerta en el cable.');
    expect(motor.describir({ tipo: 'puertas', hay: true }, sin)).toBe(
      'Pone una puerta al final de cada tramo',
    );
    expect(contar(sin, { tipo: 'puertas', hay: true })).toBe(
      'Al final de cada tramo que queda hay ahora una puerta que lee la cifra y la vuelve a escribir.',
    );
  });

  it('cada botón dice lo que va a pasar', () => {
    expect(motor.describir({ tipo: 'tramo' }, motor.iniciar(CON))).toBe('El mensaje cruza el tramo 1');
    expect(motor.describir({ tipo: 'tramo' }, llegar(CON))).toBe(
      'El mensaje intenta seguir, pero ya no queda cable',
    );
  });
});

describe('los límites del ruido', () => {
  it.each([0, 1500])('%i mV se admite', (mv) => {
    expect(hacer(motor.iniciar(CON), { tipo: 'ruido', mv }).ruido).toBe(mv);
  });

  it.each([-1, 1501, 0.5])('%d mV se rechaza', (mv) => {
    expect(contar(motor.iniciar(CON), { tipo: 'ruido', mv })).toBe('El ruido va de 0 V a 1,5 V por tramo.');
  });
});

describe('lo que se vigila en cada paso', () => {
  const [deLasPuertas, deLaTension] = motor.invariantes;

  it('las puertas prometen que no se pierde nada mientras el ruido quepa en el margen', () => {
    const exige = (cambios: Partial<Configuracion>, ...acciones: readonly Accion[]) =>
      deLasPuertas?.exigible?.(hacer(motor.iniciar({ ...CON, ...cambios }), ...acciones));
    expect(exige({})).toBe(true);
    expect(exige({ ruido: 401 })).toBe(false);
    expect(exige({ puertas: false }, { tipo: 'tramo' })).toBe(false);
    expect(deLasPuertas?.seCumple(conLlegadas([1], 700))).toBe(false);
  });

  it.each([
    [0, true],
    [3300, true],
    [-1, false],
    [3301, false],
  ])('una cifra con %i mV: ¿cabe en la alimentación? %s', (llega, cabe) => {
    expect(deLaTension?.seCumple(conLlegadas([1, 1], 2400, llega))).toBe(cabe);
  });
});
