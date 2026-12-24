import { describe, expect, it } from 'vitest';
import { corridaDe, motor, primeraDe, puntosDe } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { HIERBA, LADRILLO } from './nivel.ts';

const ANDAR: Configuracion = { manera: 'numeros', velocidad: 2, sopla: false };
const PUNTOS: Configuracion = { ...ANDAR, manera: 'puntos' };

function tras(configuracion: Configuracion, imagenes: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < imagenes; i++) estado = motor.reducir(estado, { tipo: 'imagen' }).estado;
  return estado;
}

function cuenta(estado: Estado, accion: Accion): readonly [number, string] {
  const paso = motor.reducir(estado, accion);
  return [paso.estado.ultimos, paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')];
}

const suelo = ({ casillas }: Estado): readonly number[] => casillas.slice(14);

describe('con números', () => {
  it('durante tres imágenes solo cambia el registro, y a la cuarta se mueven los números', () => {
    const [antes, despues] = [tras(ANDAR, 3), tras(ANDAR, 4)];
    expect(antes).toMatchObject({ bytes: 3, escritas: [], casillas: motor.iniciar(ANDAR).casillas });
    expect([corridaDe(antes), corridaDe(despues), primeraDe(despues)]).toEqual([6, 0, 1]);
    // El suelo tiene su hueco en la columna 6 del nivel.
    expect([suelo(antes), suelo(despues)]).toEqual([
      [3, 3, 3, 3, 3, 3, 0],
      [3, 3, 3, 3, 3, 0, 3],
    ]);
    expect(despues.ultimos).toBe(22);
  });

  it('ocho imágenes son 50 bytes, y con todos los puntos, 1152', () => {
    expect([tras(ANDAR, 8).bytes, tras(PUNTOS, 8).bytes]).toEqual([50, 1152]);
  });

  it('de casilla en casilla el registro no hace falta', () => {
    expect(tras({ ...ANDAR, velocidad: 8 }, 1)).toMatchObject({ ultimos: 21, origen: 8 });
  });

  it('el nivel vuelve a empezar cuando se acaba', () => {
    expect(tras({ ...ANDAR, velocidad: 8 }, 20).casillas).toEqual(motor.iniciar(ANDAR).casillas);
  });
});

describe('lo que toca el lector', () => {
  const [QUIETA, CORRIDA] = [tras(PUNTOS, 0), tras(PUNTOS, 1)];

  it('un ladrillo es 1 byte con números, y con puntos los trozos en los que cae', () => {
    expect(cuenta(tras(ANDAR, 1), { tipo: 'pon' })).toEqual([
      1,
      'Se escribe un 2 y ya hay un ladrillo en la casilla de en medio. Es 1 byte.',
    ]);
    expect(cuenta(QUIETA, { tipo: 'pon' })[0]).toBe(8);
    expect(cuenta(CORRIDA, { tipo: 'pon' })[0]).toBe(16);
  });

  it('se quita con la misma acción, y el del nivel vuelve cuando se pasa otra vez', () => {
    const puesto = motor.reducir(tras(ANDAR, 0), { tipo: 'pon' }).estado;
    expect(motor.describir({ tipo: 'pon' }, puesto)).toBe('Quita el ladrillo de en medio');
    expect(motor.reducir(puesto, { tipo: 'pon' }).estado.casillas).toEqual(tras(ANDAR, 0).casillas);
  });

  it('cambiar una tesela cuesta 8 bytes con números, la vea quien la vea', () => {
    expect(cuenta(tras(ANDAR, 0), { tipo: 'dibuja', tesela: HIERBA })).toEqual([
      8,
      'La tesela 3 tiene otro dibujo. Son 8 bytes, y cambian todas las casillas con un 3, que ahora son 6.',
    ]);
    // Seis hierbas quietas son seis trozos.
    expect(cuenta(QUIETA, { tipo: 'dibuja', tesela: HIERBA })[0]).toBe(48);
    // Los dos ladrillos corridos dos puntos caen en tres.
    expect(cuenta(CORRIDA, { tipo: 'dibuja', tesela: LADRILLO })[0]).toBe(24);
  });
});

describe('el viento', () => {
  it('con la pantalla quieta son 8 bytes, y con todos los puntos, los de cada hierba', () => {
    const quieta = { ...ANDAR, velocidad: 0, sopla: true };
    expect(tras(quieta, 3)).toMatchObject({ bytes: 24, dibujos: [0, 0, 0, 1], origen: 0 });
    expect(tras({ ...quieta, manera: 'puntos' }, 3).bytes).toBe(144);
  });

  it('sin viento no se puede estar quieto', () => {
    expect(motor.iniciar({ ...ANDAR, velocidad: 0 }).velocidad).toBe(1);
  });
});

it('los puntos de un trozo corrido salen de dos teselas', () => {
  const linea = (estado: Estado): string =>
    puntosDe(estado, 16, 0)
      .map((uno) => (uno ? '#' : '.'))
      .join('');
  // La fila del suelo, quinto trozo: hierba, y cuatro puntos más allá, hierba otra vez.
  expect(linea(tras(ANDAR, 0))).toBe('..#..#..');
  expect(linea(tras(ANDAR, 2))).toBe('.#....#.');
  // Y en el sexto empieza el hueco.
  const sexto = puntosDe(tras(ANDAR, 2), 17, 3).map(Number);
  expect(sexto).toEqual([1, 1, 1, 1, 0, 0, 0, 0]);
});

it('lo cuenta entero', () => {
  const de = (configuracion: Configuracion, imagenes: number): string =>
    cuenta(tras(configuracion, imagenes), { tipo: 'imagen' })[1];
  expect(de(ANDAR, 0)).toBe('El registro corre la imagen 2 puntos. Los números siguen donde estaban.');
  expect(de(ANDAR, 3)).toBe(
    'Los números se mueven una casilla y entra la columna 7 del nivel. La imagen queda sin correr.',
  );
  expect(de({ ...PUNTOS, sopla: true }, 0)).toBe(
    'Se dibuja otra vez la pantalla entera, 144 bytes. La hierba cambia de dibujo.',
  );
  expect(de({ ...ANDAR, velocidad: 0, sopla: true }, 0)).toBe('La hierba cambia de dibujo, y son 8 bytes.');
});

it('la columna tapada solo existe con números', () => {
  expect(motor.examinar(tras(ANDAR, 1), 'memoria/2-6')?.explicacion).toBe(
    'Es la columna que entra. Ya asoman 2 puntos.',
  );
  expect(motor.examinar(tras(PUNTOS, 1), 'memoria/2-6')).toBeNull();
  expect(motor.examinar(tras(PUNTOS, 1), 'memoria/2-5')?.valor).toBe('8 bytes, hierba y cielo');
});
