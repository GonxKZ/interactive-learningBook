import { describe, expect, it } from 'vitest';
import { camposALaVista, mesaDelDecodificador, renglonesDeCampos, trozosALaVista } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDelDecodificador;

function hacer(configuracion: Configuracion, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar(configuracion),
  );
}
function hastaElFinal(estado: Estado): Estado {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : hastaElFinal(motor.reducir(estado, accion).estado);
}
const textos = ({ trozos }: Estado): readonly (string | null)[] => trozos.map(({ texto }) => texto);
const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const finales = (id: string): readonly Estado[] => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  const { configuracion, comparar } = escena;
  return [configuracion, comparar?.configuracion]
    .filter((una) => una !== undefined)
    .map((una) => hastaElFinal(motor.iniciar(una)));
};

const CUATRO = { isa: 'x86-64', bytes: '48 03 04 cf', desde: 0 } as const;
const LEER = { tipo: 'leer' } as const;

describe('los mismos bytes con cada reglamento', () => {
  it('son una instrucción, dos o ninguna', () => {
    expect(textos(hastaElFinal(hacer(CUATRO)))).toEqual(['addq (%rdi,%rcx,8), %rax']);
    expect(textos(hastaElFinal(hacer(CUATRO, { tipo: 'cambiar-isa', isa: 'riscv64' })))).toEqual([
      'addi a0, sp, 388',
      'sw s1, 24(a4)',
    ]);
    expect(textos(hastaElFinal(hacer(CUATRO, { tipo: 'cambiar-isa', isa: 'aarch64' })))).toEqual([null]);
  });

  it('un byte tarde son otra cosa', () => {
    expect(textos(hastaElFinal(hacer(CUATRO, { tipo: 'empezar-en', lugar: 1 })))).toEqual([
      'addl (%rdi,%rcx,8), %eax',
    ]);
  });

  it('lo que no se entiende ocupa lo mínimo que puede medir una instrucción', () => {
    const largos = (isa: Configuracion['isa'], bytes: string): readonly number[] =>
      hastaElFinal(motor.iniciar({ isa, bytes, desde: 0 })).trozos.map(({ largo }) => largo);
    expect(largos('x86-64', '06 90')).toEqual([1, 1]);
    expect(largos('riscv64', '00 00 01 00')).toEqual([2, 2]);
    expect(largos('riscv64', 'ff ff ff ff 01 00')).toEqual([4, 2]);
    expect(largos('aarch64', '00 00 00 00 1f 20 03 d5')).toEqual([4, 4]);
  });

  it('una instrucción a la que le faltan bytes se queda con los que hay', () => {
    const cortada = hacer({ ...CUATRO, bytes: 'b8 00 00' }, LEER);
    expect(cortada.trozos).toMatchObject([{ lugar: 0, largo: 3, texto: null }]);
    expect(motor.siguiente(cortada)).toBeNull();
  });
});

describe('lo que cuenta', () => {
  it('dice cuánto mide y qué hace lo que lee', () => {
    expect(contar(hacer(CUATRO), LEER)).toBe(
      '4 bytes son `addq (%rdi,%rcx,8), %rax`. Suma a rax los 8 bytes que hay en la dirección rdi + 8·rcx.',
    );
    expect(contar(hacer({ ...CUATRO, bytes: 'c3' }), LEER)).toMatch(/^Un byte es `retq`\./u);
    expect(contar(hacer({ ...CUATRO, bytes: '06' }), LEER)).toMatch(/^Aquí no se sabe leer nada\. /u);
  });

  it('explica por qué no hace algo', () => {
    expect(contar(hacer(CUATRO, LEER), LEER)).toBe('Ya se han leído todos los bytes.');
    expect(contar(hacer(CUATRO), { tipo: 'empezar-en', lugar: 4 })).toBe('Solo hay 4 bytes.');
    expect(contar(hacer(CUATRO), { tipo: 'empezar-en', lugar: -1 })).toBe('Solo hay 4 bytes.');
    expect(contar(hacer({ ...CUATRO, bytes: 'c3' }), { tipo: 'empezar-en', lugar: 1 })).toBe(
      'Solo hay 1 byte.',
    );
    expect(contar(hacer(CUATRO), { tipo: 'empezar-en', lugar: 0 })).toBe('Ya se empieza por ahí.');
    expect(contar(hacer(CUATRO), { tipo: 'cambiar-isa', isa: 'x86-64' })).toBe('Ya se lee como x86-64.');
  });

  it('al cambiar de sitio o de reglamento se olvida de lo leído', () => {
    const leido = hacer(CUATRO, LEER);
    expect(contar(leido, { tipo: 'empezar-en', lugar: 0 })).toBe('Se vuelve a empezar, ahora por el byte 1.');
    expect(contar(leido, { tipo: 'cambiar-isa', isa: 'riscv64' })).toBe(
      'Los mismos bytes, leídos como RISC-V.',
    );
    expect(motor.reducir(leido, { tipo: 'cambiar-isa', isa: 'riscv64' }).estado.trozos).toEqual([]);
  });

  it('nombra cada acción', () => {
    const leido = hacer({ ...CUATRO, bytes: 'c3 c3' }, LEER);
    expect(motor.describir(LEER, leido)).toBe('Lee a partir del byte 2');
    expect(motor.describir({ tipo: 'empezar-en', lugar: 1 }, leido)).toBe('Empieza por el byte 2');
    expect(motor.describir({ tipo: 'cambiar-isa', isa: 'aarch64' }, leido)).toBe(
      'Lee los bytes como AArch64',
    );
  });
});

describe('las piezas', () => {
  const tarde = hacer({ ...CUATRO, bytes: '90 48 03 04 cf 06 c3', desde: 1 }, LEER, LEER);
  const pieza = (id: string) => motor.examinar(tarde, id);

  it('cada byte dice de qué instrucción es', () => {
    expect(pieza('byte-0')?.explicacion).toBe('Se ha quedado fuera, porque se empieza a leer más adelante.');
    expect(pieza('byte-1')).toMatchObject({
      nombre: 'Byte 2, `48`',
      valor: '`0100 1000`',
      explicacion: 'Aquí empieza `addq (%rdi,%rcx,8), %rax`.',
      relaciones: [{ tipo: 'alimenta', hacia: 'trozo-1' }],
    });
    expect(pieza('byte-2')?.explicacion).toBe('Es parte de `addq (%rdi,%rcx,8), %rax`.');
    expect(pieza('byte-5')?.explicacion).toBe('Con este reglamento no se sabe leer.');
    expect(pieza('byte-6')).toMatchObject({ explicacion: 'Todavía no se ha leído.', relaciones: [] });
    expect(pieza('byte-7')).toBeNull();
  });

  it('cada instrucción tiene sus campos, con los bits que ocupan', () => {
    expect(pieza('trozo-1')).toMatchObject({ valor: '4 bytes', padre: 'lectura' });
    expect(pieza('trozo-1/base')).toMatchObject({
      padre: 'trozo-1',
      valor: '`111`',
      cifras: [{ nombre: 'Bits', valor: '26 a 24' }],
    });
    expect(pieza('trozo-1/w')?.cifras).toMatchObject([{ valor: '3' }]);
    expect(pieza('trozo-5')).toMatchObject({ nombre: 'Sin leer, byte 6', valor: '1 byte', partes: [] });
    expect([pieza('trozo-2'), pieza('trozo-1/nada'), pieza('trozo-1/base/mas'), pieza('nada')]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('separa los campos de la última que ha leído, y con más de 16 bytes, los de ninguna', () => {
    const conCampos = (cuantos: number): readonly boolean[] => {
      // Un `ret` detrás de otro: cada uno es un byte.
      const estado = hacer({ isa: 'x86-64', bytes: 'c3'.repeat(cuantos), desde: 0 }, LEER, LEER, LEER);
      expect(motor.examinar(estado, 'trozo-0/codigo') === null).toBe(cuantos > 16);
      return [0, 1, 2].map((lugar) => (motor.examinar(estado, `trozo-${lugar}`)?.partes ?? []).length > 0);
    };
    expect(conCampos(16)).toEqual([false, false, true]);
    expect(conCampos(17)).toEqual([false, false, false]);
  });
  it('en RISC-V separa los de todas, para leerlos en columna', () => {
    const [cuatro] = finales('campos-fijos');
    expect(cuatro === undefined ? [] : trozosALaVista(cuatro).map(({ lugar }) => lugar)).toEqual([
      0, 4, 8, 12,
    ]);
    for (const trozo of cuatro?.trozos ?? []) {
      expect(cuatro === undefined ? [] : camposALaVista(cuatro, trozo)).toBe(trozo.campos);
    }
  });

  const lectura = (isa: Configuracion['isa'], bytes: string): Estado =>
    hastaElFinal(motor.iniciar({ isa, bytes, desde: 0 }));
  it.each([
    ['x86-64', 'c3', 1],
    // `movl $0, %eax`: el código y el número de cuatro bytes.
    ['x86-64', 'b8 00 00 00 00', 2],
    // `movq $1, 0x100(%rsp)`: cuatro bytes sueltos y dos números de cuatro.
    ['x86-64', '48 c7 84 24 00 01 00 00 01 00 00 00', 6],
    ['aarch64', '00 00 80 d2', 4],
    ['riscv64', '33 86 c6 00', 1],
    ['x86-64', '06', 0],
  ] as const)('en %s, los campos de `%s` ocupan %s renglones', (isa, bytes, esperados) => {
    const [trozo] = lectura(isa, bytes).trozos;
    expect(trozo === undefined ? -1 : renglonesDeCampos(isa, trozo)).toBe(esperados);
  });
  it('al volver a empezar no se cita una instrucción que ya no se veía', () => {
    const doce = lectura('x86-64', 'c3'.repeat(12));
    const { sucesos } = motor.reducir(doce, { tipo: 'empezar-en', lugar: 3 });
    const citadas = sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? []);
    expect(citadas).toContain('trozo-5');
    expect(citadas).not.toContain('trozo-4');
  });
  it('se ven las últimas que caben, y un byte no apunta a una que no se ve', () => {
    const doce = lectura('x86-64', 'c3'.repeat(12));
    // Siete renglones con el texto y uno con los campos de la última.
    expect(motor.examinar(doce, 'lectura')?.partes).toEqual(
      [5, 6, 7, 8, 9, 10, 11].map((lugar) => `trozo-${lugar}`),
    );
    expect(motor.examinar(doce, 'lectura')?.valor).toBe('12 instrucciones');
    expect(motor.examinar(doce, 'byte-4')).toMatchObject({
      explicacion: 'Aquí empieza `retq`.',
      relaciones: [],
    });
    expect(motor.examinar(doce, 'byte-5')?.relaciones).toMatchObject([{ hacia: 'trozo-5' }]);
  });
  it.each([
    [16, 7],
    [17, 5],
    [24, 5],
    [25, 4],
    [32, 4],
    [40, 3],
    [64, 3],
  ])(
    'con %i bytes quedan a la vista %i instrucciones: cada fila de bytes quita un renglón',
    (bytes, vistas) => {
      expect(motor.examinar(lectura('x86-64', 'c3'.repeat(bytes)), 'lectura')?.partes).toHaveLength(vistas);
    },
  );

  it('los conjuntos dicen por dónde va la lectura', () => {
    expect(pieza('reglamento')?.valor).toBe('x86-64');
    expect(pieza('bytes')).toMatchObject({
      valor: '7 bytes',
      explicacion: 'Se empieza a leer por el número 2. Los de antes se quedan sin leer.',
    });
    expect(pieza('lectura')).toMatchObject({
      valor: '1 instrucción',
      explicacion: 'Lo siguiente empieza en el byte 7.',
      partes: ['trozo-1', 'trozo-5'],
    });
    const acabada = hacer(CUATRO, LEER);
    expect(motor.examinar(acabada, 'lectura')?.explicacion).toBe('Ya no queda ningún byte por leer.');
    expect(motor.examinar(acabada, 'bytes')?.explicacion).toMatch(/^Se leen desde el primero\./u);
  });
});

describe('las escenas', () => {
  const respuesta = (id: string): string => {
    const prediccion = escenarios.find((una) => una.id === id)?.prediccion;
    const [uno, otro] = finales(id);
    if (prediccion?.segun !== 'las-dos-historias' || uno === undefined || otro === undefined) {
      throw new Error(`«${id}» no compara dos historias`);
    }
    const pareja = [
      { estado: uno, terminada: true },
      { estado: otro, terminada: true },
    ] as const;
    return `${String(prediccion.opciones[prediccion.correcta(pareja)])}. ${prediccion.explicacion(pareja)}`;
  };

  it('los mismos bytes son una instrucción para x86-64 y dos para RISC-V', () => {
    expect(respuesta('mismos-bytes')).toMatch(/^Una y dos\. Para x86-64 hay 1, y para RISC-V, 2\./u);
  });
  it('el que empieza un byte tarde coincide enseguida', () => {
    expect(respuesta('empezar-tarde')).toMatch(/^Una\. Lee una y ya coincide\./u);
    const [bien] = finales('empezar-tarde');
    expect(bien === undefined ? [] : textos(bien)).toHaveLength(12);
  });
  it('los cuatro formatos de RISC-V son los del capítulo', () => {
    expect(finales('campos-fijos').map(textos)).toEqual([
      ['add a2, a3, a2', 'ld a3, 0(a0)', 'sd a3, 0(a0)', 'lui a0, 16'],
    ]);
  });
});

describe('lo que no se puede configurar', () => {
  it.each(['', 'c', 'zz', 'c3 '.repeat(65)])('rechaza «%s»', (bytes) => {
    expect(() => motor.iniciar({ ...CUATRO, bytes })).toThrow('Hacen falta de 1 a 64 bytes');
  });
  it.each([-1, 4, 0.5])('no empieza por el byte %d', (desde) => {
    expect(() => motor.iniciar({ ...CUATRO, desde })).toThrow('No se puede empezar');
  });
});

describe('los invariantes', () => {
  const [seguidos, repartidos] = motor.invariantes;
  const leida = hacer(CUATRO, LEER);
  const [trozo] = leida.trozos;
  it('se cumplen después de leer', () => {
    expect([seguidos?.seCumple(leida), repartidos?.seCumple(leida)]).toEqual([true, true]);
  });
  it('notan un trozo movido y un campo que falta', () => {
    if (trozo === undefined) throw new Error('No se ha leído nada');
    expect(seguidos?.seCumple({ ...leida, trozos: [{ ...trozo, lugar: 1 }] })).toBe(false);
    expect(seguidos?.seCumple({ ...leida, trozos: [trozo, trozo] })).toBe(false);
    expect(repartidos?.seCumple({ ...leida, trozos: [{ ...trozo, campos: trozo.campos.slice(1) }] })).toBe(
      false,
    );
  });
});

describe('los nombres', () => {
  // Lo encontró la CI con la semilla 1724994976: los dos se llamaban «Código de operación».
  it('dos códigos de operación de dos instrucciones no se llaman igual', () => {
    const leidos = hacer(
      { isa: 'riscv64', bytes: '33 86 c6 00 83 36 05 00 23 30 d5 00 37 05 01 00', desde: 0 },
      { tipo: 'cambiar-isa', isa: 'x86-64' },
      LEER,
      LEER,
    );
    const nombre = (id: string): string | undefined => motor.examinar(leidos, id)?.nombre;
    expect(nombre('trozo-0/codigo')).toBe('Código de operación, byte 1');
    expect(nombre('trozo-6/codigo')).toBe('Código de operación, byte 7');
  });
  it('dicen en qué bytes está cada cosa', () => {
    const suma = hacer({ ...CUATRO, bytes: '48 81 c1 00 01 00 00 90' }, LEER);
    const ids = ['trozo-0', ...(motor.examinar(suma, 'trozo-0')?.partes ?? [])];
    expect(ids.map((id) => motor.examinar(suma, id)?.nombre)).toEqual([
      '`addq $256, %rcx`, bytes 1 a 7',
      'Prefijo REX, byte 1',
      'W, byte 1',
      'R, byte 1',
      'X, byte 1',
      'B, byte 1',
      'Código de operación, byte 2',
      'Modo, byte 3',
      'Más código de operación, byte 3',
      'Registro o memoria, byte 3',
      'Inmediato, bytes 4 a 7',
    ]);
    // Sus bits están repartidos entre el primer byte y el último.
    const guarda = hacer({ isa: 'riscv64', bytes: '23 30 d5 00', desde: 0 }, LEER);
    expect(motor.examinar(guarda, 'trozo-0/inmediato')?.nombre).toBe('Inmediato, bytes 1 a 4');
  });
});
