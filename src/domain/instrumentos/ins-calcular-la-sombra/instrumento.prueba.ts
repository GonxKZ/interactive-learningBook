import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLaSombra, motor } from './instrumento.ts';
import type { Configuracion, Situacion } from './instrumento.ts';
import { TAMANOS_DE_ACCESO } from './sombra.ts';
import type { TamanoDeAcceso, Vida } from './sombra.ts';

const accion = (
  bytes: number,
  desde: number,
  tamano: TamanoDeAcceso,
  vida: Vida = 'vivo',
  bloques = 2,
): Configuracion => ({ montaje: { bytes, bloques, vida }, acceso: { desde, tamano } });

/** Lo que se cuenta en cada paso, y cómo queda. */
function seguir(configuracion: Configuracion): { textos: readonly string[]; final: Situacion } {
  let final = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let paso = motor.siguiente(final); paso !== null; paso = motor.siguiente(final)) {
    const { estado, sucesos } = motor.reducir(final, paso);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    final = estado;
  }
  return { textos, final };
}

const ultimos = (configuracion: Configuracion): readonly string[] => seguir(configuracion).textos.slice(-2);

describe('lo que cuenta de cada paso', () => {
  it('hace la cuenta entera de los 13 bytes', () => {
    expect(seguir(accion(13, 12, 4)).textos).toEqual([
      '`0x7c1ff67e001c` entre ocho, más el desplazamiento, da `0xf847ecf4003`. Ahí está su sombra.',
      'El byte de sombra vale `05`. Solo se pueden tocar los 5 primeros bytes de su grupo.',
      'El acceso llega hasta el byte 8 del grupo y solo valen 5. Avisa y para el programa.',
      'Ha hecho bien en avisar, porque el acceso se sale de `a`.',
    ]);
  });

  it.each([
    [
      accion(13, 12, 1),
      'El acceso llega hasta el byte 5 del grupo y valen 5. Lo deja pasar.',
      'Ha hecho bien en callar, porque el acceso cae entero dentro de `a`.',
    ],
    [
      accion(100, 176, 1),
      'Es un 0, así que deja pasar el acceso sin mirar nada más.',
      'Se le ha escapado un error, porque el acceso se sale de `a` y cae en `b`.',
    ],
    [
      accion(8, 6, 4),
      'Es un 0, así que deja pasar el acceso sin mirar nada más.',
      'Se le ha escapado un error, porque el acceso se sale de `a`.',
    ],
    [
      accion(24, 0, 1, 'en-cuarentena'),
      '`fd` es un número negativo. Avisa y para el programa.',
      'Ha hecho bien en avisar, porque el bloque `a` ya se había liberado.',
    ],
    [
      accion(24, 0, 1, 'entregado-a-otro'),
      'Es un 0, así que deja pasar el acceso sin mirar nada más.',
      'Se le ha escapado un error, porque el bloque `a` ya se había liberado.',
    ],
    [
      accion(16, 2, 4),
      'Es un 0, así que deja pasar el acceso sin mirar nada más.',
      'Ha callado porque el acceso cae entero dentro de `a`. Está mal alineado, y eso lo mira otro detector.',
    ],
  ])('decide y se compara con C (%#)', (configuracion, decision, contraste) => {
    expect(ultimos(configuracion)).toEqual([decision, contraste]);
  });

  it('dice qué significa cada byte de sombra', () => {
    const lee = (configuracion: Configuracion): string | undefined => seguir(configuracion).textos[1];
    expect(lee(accion(9, 8, 1))).toBe(
      'El byte de sombra vale `01`. Solo se puede tocar el primer byte de su grupo.',
    );
    expect(lee(accion(8, 8, 4))).toMatch(/`fa`\. No se puede tocar ninguno, porque son zona roja\.$/u);
    expect(lee(accion(24, 0, 1, 'en-cuarentena'))).toMatch(
      /`fd`\. No se .+ porque el bloque está liberado\.$/u,
    );
  });

  it('no deja saltarse pasos', () => {
    const inicio = motor.iniciar(accion(13, 12, 4));
    const salto = motor.reducir(inicio, { paso: 'decide' });
    expect(salto.estado).toBe(inicio);
    expect(salto.sucesos.map(({ texto }) => texto)).toEqual([
      'Todavía no. Antes hay otro paso: calcula la dirección de la sombra.',
    ]);
    const { final } = seguir(accion(13, 12, 4));
    expect(motor.reducir(final, { paso: 'lee' }).sucesos.map(({ texto }) => texto)).toEqual([
      'La comprobación ha terminado.',
    ]);
  });
});

describe('las piezas', () => {
  const inicio = motor.iniciar(accion(13, 12, 4));
  const { final } = seguir(accion(13, 12, 4));
  const valor = (situacion: Situacion, id: string): string | undefined =>
    motor.examinar(situacion, id)?.valor;

  it('la memoria alterna zonas rojas y bloques', () => {
    expect(motor.piezas(inicio)).toEqual(['memoria', 'sombra', 'acceso', 'cuenta', 'veredicto']);
    expect(motor.examinar(inicio, 'memoria')?.partes).toEqual([
      'zona-roja-1',
      'bloque-a',
      'zona-roja-2',
      'bloque-b',
      'zona-roja-3',
    ]);
    expect(valor(inicio, 'zona-roja-2')).toBe('16 bytes');
    expect(motor.examinar(inicio, 'bloque-a')?.partes).toEqual(['grano-2', 'grano-3']);
    expect(motor.examinar(inicio, 'nada')).toBeNull();
  });

  it('cada byte de sombra describe su grupo', () => {
    expect(valor(inicio, 'sombra/3')).toBe('`05`');
    expect(valor(final, 'sombra/3')).toBe('`05`, leído');
    expect(motor.examinar(inicio, 'sombra/3')?.relaciones).toMatchObject([
      { tipo: 'describe', hacia: 'grano-3' },
    ]);
    expect(motor.examinar(inicio, 'acceso')?.relaciones).toMatchObject([
      { tipo: 'apunta', hacia: 'grano-3' },
    ]);
  });

  it('el acceso dice a cuánto está del principio de `a`, también por delante', () => {
    expect(valor(inicio, 'acceso')).toBe('4 bytes desde `a + 12`');
    expect(valor(motor.iniciar(accion(13, -16, 1)), 'acceso')).toBe('1 byte desde `a - 16`');
  });

  it('la cuenta se rellena al hacerla', () => {
    expect(valor(inicio, 'cuenta')).toBe('por hacer');
    expect(valor(inicio, 'cuenta/entre-ocho')).toBe('sin calcular');
    expect(valor(final, 'cuenta')).toBe('hecha');
    expect(valor(final, 'cuenta/direccion')).toBe('`0x7c1ff67e001c`');
    expect(valor(final, 'cuenta/entre-ocho')).toBe('`0xf83fecfc003`');
    expect(valor(final, 'cuenta/sombra')).toBe('`0xf847ecf4003`');
    expect(motor.examinar(final, 'cuenta/sombra')?.relaciones).toMatchObject([{ hacia: 'sombra/3' }]);
  });

  it('el veredicto dice si acierta', () => {
    expect(valor(inicio, 'veredicto')).toBe('por decidir');
    expect(valor(final, 'veredicto')).toBe('avisa, y acierta');
    expect(valor(seguir(accion(100, 176, 1)).final, 'veredicto')).toBe('deja pasar, y se equivoca');
  });

  it('un bloque liberado lo dice, y el de al lado sigue vivo', () => {
    const enCuarentena = motor.iniciar(accion(24, 0, 1, 'en-cuarentena'));
    expect(valor(enCuarentena, 'bloque-a')).toBe('liberado, en cuarentena');
    expect(valor(enCuarentena, 'bloque-b')).toBe('vivo');
    expect(valor(motor.iniciar(accion(24, 0, 1, 'entregado-a-otro')), 'bloque-a')).toBe(
      'liberado y entregado a otro',
    );
  });
});

it('la pregunta de los 13 bytes: solo avisa en la lectura de cuatro', () => {
  const [primera] = mesaDeLaSombra.escenarios;
  expect(responderEscena(motor, primera)).toMatchObject({ opcion: 1 });
});

test.prop([
  fc.integer({ min: 1, max: 184 }),
  fc.integer({ min: 0, max: 40 }),
  fc.constantFrom(...TAMANOS_DE_ACCESO),
  fc.constantFrom<Vida>('vivo', 'en-cuarentena', 'entregado-a-otro'),
])('los invariantes se cumplen con cualquier acceso alineado o sin alinear', (bytes, desde, tamano, vida) => {
  const { final } = seguir(accion(bytes, desde, tamano, vida));
  for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(final), nombre).toBe(true);
});
