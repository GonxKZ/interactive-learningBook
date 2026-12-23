import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Estado, Hecho, Rechazo } from './estado.ts';
import { motor } from './motor.ts';

const HABITUAL: Configuracion = { caja: 0x20000000, quietas: 0x20000800, pila: 0x20002000, guardia: null };
const GUARDIA = { numero: 0, base: 0x20000820, tamano: 32, permiso: 'nada', ejecutable: false } as const;
const AVANZAR: Accion = { tipo: 'avanzar' };

const contar = (hecho: Hecho): string => motor.narrar({ ...hecho, piezas: [] }).texto;

/** Lo que se cuenta y lo que se anuncia antes de cada paso, hasta que el programa para. */
function historia(configuracion: Configuracion) {
  let estado = motor.iniciar(configuracion);
  const contado: string[] = [];
  const anunciado: string[] = [];
  while (motor.siguiente(estado) !== null) {
    anunciado.push(motor.describir(AVANZAR, estado));
    const paso = motor.reducir(estado, AVANZAR);
    ({ estado } = paso);
    contado.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  anunciado.push(motor.describir(AVANZAR, estado));
  return { contado, anunciado, estado };
}

const DE_LA_CAJA = 'Esos bytes son también de la caja.';
const DE_QUIETAS = 'Esos bytes son también de `quietas`. Todavía no se ha usado, así que no se nota.';

describe('el programa contado entero', () => {
  it('sin MPU', () => {
    const { contado, anunciado } = historia(HABITUAL);
    expect(contado).toEqual([
      '`main` escribe las 256 partículas. Las pares van hacia la derecha y las impares, hacia la izquierda.',
      '`dibujar` guarda dos registros en la pila, desde 0x20001FF8. Uno es la dirección de vuelta.',
      `\`dibujar\` pone a cero 8 bytes desde 0x200007F8. ${DE_LA_CAJA}`,
      `\`dibujar\` pone a cero 4 bytes desde 0x20000800. ${DE_QUIETAS}`,
      '`dibujar` pone a cero 6132 bytes desde 0x20000804. Son solo de la pantalla.',
      `El punto de la partícula 0 cae en 0x200007F8. ${DE_LA_CAJA}`,
      'Pinta los puntos de las partículas 1 a 191, y todos caen dentro de la pantalla.',
      `El punto de la partícula 192 cae en 0x200007F8. ${DE_LA_CAJA}`,
      'Pinta los puntos de las partículas 193 a 255, y todos caen dentro de la pantalla.',
      '`main` cuenta 1 partícula con sentido 0. No tendría que haber ninguna.',
    ]);
    expect(anunciado).toEqual([
      '`main` llena la caja',
      '`dibujar` guarda dos registros en la pila',
      '`dibujar` pone a cero puntos desde 0x200007F8',
      '`dibujar` pone a cero puntos desde 0x20000800',
      '`dibujar` pone a cero puntos desde 0x20000804',
      '`dibujar` pinta desde la partícula 0',
      '`dibujar` pinta desde la partícula 1',
      '`dibujar` pinta desde la partícula 192',
      '`dibujar` pinta desde la partícula 193',
      '`main` cuenta las partículas quietas',
      'El programa ha acabado',
    ]);
  });

  it('con una región sin permisos', () => {
    const { contado, anunciado } = historia({ ...HABITUAL, guardia: GUARDIA });
    expect(contado.slice(-2)).toEqual([
      '`dibujar` pone a cero 28 bytes desde 0x20000804. Son solo de la pantalla.',
      'Fallo. La región 0 de la MPU no deja escribir en 0x20000820. Antes se ha estropeado 1 partícula, y eso no lo deshace nadie.',
    ]);
    expect(anunciado.at(-1)).toBe('El programa está parado en un fallo');
  });
});

describe('cada suceso', () => {
  it.each<[string, Hecho, string]>([
    ['a medio llenar', { tipo: 'llena', particulas: 32 }, '`main` ha escrito 32 partículas.'],
    [
      'varios puntos encima de `quietas`',
      { tipo: 'dibuja', desde: 3, hasta: 9, direccion: 0x20000800, pisa: 'quietas' },
      `Los puntos de las partículas 3 a 9 caen encima de otra cosa. El último, en 0x20000800. ${DE_QUIETAS}`,
    ],
    [
      'un punto encima de los registros',
      { tipo: 'dibuja', desde: 9, hasta: 9, direccion: 0x20001ff8, pisa: 'registros' },
      'El punto de la partícula 9 cae en 0x20001FF8. Esos bytes son también de los registros que `dibujar` guardó al entrar.',
    ],
    [
      'ninguna quieta',
      { tipo: 'cuenta', quietas: 0 },
      '`main` cuenta las partículas con sentido 0 y no hay ninguna, como tiene que ser.',
    ],
    [
      'dos quietas',
      { tipo: 'cuenta', quietas: 2 },
      '`main` cuenta 2 partículas con sentido 0. No tendría que haber ninguna.',
    ],
    [
      'un sitio sin memoria',
      { tipo: 'falla', fallo: { clase: 'nadie', direccion: 0x1ffffff0, estropeadas: 0 } },
      'Fallo. En 0x1FFFFFF0 no hay memoria que conteste. Hasta aquí no se ha estropeado ninguna partícula.',
    ],
    [
      'varias estropeadas',
      { tipo: 'falla', fallo: { clase: 'mpu', direccion: 0x20000820, estropeadas: 5 } },
      'Fallo. La región 0 de la MPU no deja escribir en 0x20000820. Antes se han estropeado 5 partículas, y eso no lo deshace nadie.',
    ],
    [
      'la dirección de vuelta',
      { tipo: 'falla', fallo: { clase: 'vuelta', direccion: 0x20001ffc, estropeadas: 1 } },
      'La dirección de vuelta que `dibujar` guardó en 0x20001FFC ya no es la que era. Al volver, el procesador irá a otro sitio, y el modelo se para aquí.',
    ],
    [
      'la caja, en otro sitio',
      { tipo: 'coloca', que: 'caja', en: 0x20000100 },
      'Ahora la caja está en 0x20000100. El programa se graba otra vez y empieza desde el principio.',
    ],
    [
      '`quietas`, en otro sitio',
      { tipo: 'coloca', que: 'quietas', en: 0x20000100 },
      'Ahora `quietas` está en 0x20000100. El programa se graba otra vez y empieza desde el principio.',
    ],
    [
      'la pila, en otro sitio',
      { tipo: 'coloca', que: 'pila', en: 0x20001f00 },
      'Ahora el principio de la pila está en 0x20001F00. El programa se graba otra vez y empieza desde el principio.',
    ],
    [
      'una región nueva',
      { tipo: 'pone-region', region: GUARDIA },
      'La MPU no dejará tocar los 32 bytes que empiezan en 0x20000820. El programa empieza desde el principio.',
    ],
    ['sin región', { tipo: 'quita-region' }, 'La MPU está apagada. El programa empieza desde el principio.'],
    [
      'nada más que hacer',
      { tipo: 'acabado' },
      'El programa ya ha acabado. Cambia algo de sitio para volver a empezar.',
    ],
  ])('%s', (_, hecho, texto) => {
    expect(contar(hecho)).toBe(texto);
  });

  it('cada cosa que no se puede hacer tiene su porqué', () => {
    const rechazos: readonly Rechazo[] = [
      'mal-alineado',
      'fuera',
      'se-pisan',
      'pila-encima',
      'tamano',
      'alineacion',
      'tapa-el-programa',
      'no-hay-region',
    ];
    const textos = rechazos.map((por) => contar({ tipo: 'rechaza', por }));
    expect(new Set(textos).size).toBe(rechazos.length);
    expect(Math.min(...textos.map(({ length }) => length))).toBeGreaterThan(20);
  });

  it('guardar los registros es cosa de la ABI y el fallo, del procesador, y todos dicen qué piezas tocan', () => {
    const piezas = ['pila'];
    const fallo = { clase: 'nadie', direccion: 0, estropeadas: 0 } as const;
    expect(motor.narrar({ tipo: 'guarda', en: 0x20001ff8, piezas })).toMatchObject({
      categoria: 'abi',
      piezas,
    });
    expect(motor.narrar({ tipo: 'falla', fallo, piezas })).toMatchObject({
      categoria: 'implementacion',
      piezas,
    });
  });
});

describe('lo que va a hacer el lector', () => {
  const estado: Estado = motor.iniciar(HABITUAL);

  it.each<[Accion, string]>([
    [{ tipo: 'colocar', que: 'caja', en: 0x20000100 }, 'Poner la caja en 0x20000100 y empezar de nuevo'],
    [
      { tipo: 'poner-region', base: 0x20000820, tamano: 32 },
      'Poner una región sin permisos de 32 bytes en 0x20000820 y empezar de nuevo',
    ],
    [{ tipo: 'quitar-region' }, 'Apagar la MPU y empezar de nuevo'],
  ])('%j', (accion, texto) => {
    expect(motor.describir(accion, estado)).toBe(texto);
  });
});
