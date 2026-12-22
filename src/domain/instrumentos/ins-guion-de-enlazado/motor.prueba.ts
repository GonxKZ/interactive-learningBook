import { describe, expect, it } from 'vitest';
import { ENLACES } from './_pruebas/enlaces.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { DEL_CAPITULO, SIN_AT, TRAS_LAS_INSTRUCCIONES } from './guiones.ts';
import { bytesGrabados, motor } from './motor.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };

interface Historia {
  readonly estado: Estado;
  readonly textos: readonly string[];
}

function historia(configuracion: Configuracion): Historia {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, AVANZAR);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
}
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

/** Un entero de 32 bits sin signo, que es como los enseña el emulador. */
const sinSigno = (numero: number): number => numero >>> 0;

describe('lo mismo que ha pasado al ejecutar cada programa en Unicorn', () => {
  const ejecutados = Object.entries(ENLACES).filter(([, { errores }]) => errores.length === 0);

  it.each(ejecutados)('%s', (_, { programa, guion, fallo, variables }) => {
    const { estado } = historia({ programa, guion });
    if (fallo !== null) {
      expect(estado.fase.tipo).toBe('perdido');
      const suyo = estado.fase.tipo === 'perdido' ? estado.fase.fallo : null;
      if (suyo !== null && 'direccion' in suyo) expect(suyo.direccion).toBe(fallo);
      else expect(suyo?.clase).toBe('sin-tabla');
      return;
    }
    expect(estado.fase.tipo).toBe('en-marcha');
    const { caja, pasos, huella } = estado.final ?? { caja: [], pasos: null, huella: null };
    const calculado: Readonly<Record<string, number | null | undefined>> = {
      caja: caja[0]?.x,
      'caja+4': caja[0]?.v,
      'caja+8': caja[1]?.x,
      'caja+12': caja[1]?.v,
      pasos,
      huella,
    };
    for (const [nombre, medidos] of Object.entries(variables)) {
      const suyo = calculado[nombre];
      if (typeof suyo === 'number')
        expect([nombre, ...medidos]).toEqual([nombre, ...medidos.map(() => sinSigno(suyo))]);
    }
    // Lo que el modelo no sabe cambia de un encendido a otro.
    if (huella === null) expect(new Set(variables['huella']).size).toBeGreaterThan(1);
  });
});

describe('el guion del capítulo', () => {
  const { estado, textos } = historia({ programa: 'caja', guion: DEL_CAPITULO });

  it('se cuenta paso a paso', () => {
    expect(textos).toEqual([
      '`.vectores` va en 0x08000000, en `FLASH`, y mide 8 bytes.',
      '`.text` va en 0x08000008, en `FLASH`, y mide 218 bytes.',
      '`.data` va en 0x20000000, en `SRAM`, y mide 32 bytes. Se carga en 0x080000E4. Son dos direcciones para los mismos bytes.',
      '`.bss` va en 0x20000020, en `SRAM`, y mide 8 bytes. No tiene bytes en el archivo, solo el tamaño.',
      'El programa enlaza sin quejas. Lo que se graba son 260 bytes.',
      'Se graban 260 bytes en la flash. El chip se apaga y se enciende, y en la SRAM hay ruido.',
      'El procesador lee 0x20002000 y pone ahí la pila. Lee 0x0800008D y salta a `arrancar`.',
      '`arrancar` copia 32 bytes desde 0x080000E4 hasta 0x20000000. La caja ya tiene sus cuatro partículas.',
      '`arrancar` pone a cero 8 bytes desde 0x20000020.',
      '`main` llega a 10 pasos, deja en `huella` 0x3bd5f y se queda dando vueltas.',
    ]);
  });

  it('deja cada cosa en su sitio', () => {
    expect(motor.piezas(estado)).toEqual(['guion', 'flash', 'sram', 'procesador']);
    expect(motor.examinar(estado, 'flash')?.partes).toEqual(['flash/vectores', 'flash/text', 'flash/data']);
    expect(motor.examinar(estado, 'sram')?.partes).toEqual([
      'sram/data',
      'sram/bss',
      'caja',
      'pasos',
      'huella',
    ]);
    expect(valor(estado, 'flash/data')).toBe('32 bytes en 0x080000E4');
    expect(valor(estado, 'sram/data')).toBe('32 bytes en 0x20000000');
    expect(motor.examinar(estado, 'flash/data')?.relaciones.map(({ hacia }) => hacia)).toEqual(['sram/data']);
    expect(valor(estado, 'nombre/datos-en-flash')).toBe('0x080000E4');
    expect(valor(estado, 'caja')).toBe('8, 7, 1, 1');
    expect(valor(estado, 'huella')).toBe('0x3bd5f');
    expect(motor.examinar(estado, 'flash/rodata')).toBeNull();
  });
});

describe('guiones cambiados', () => {
  it('sin AT, la caja no viaja y main se la encuentra con ruido', () => {
    const { estado, textos } = historia({ programa: 'caja', guion: SIN_AT });
    expect(textos).toContain('El programa enlaza sin quejas. Lo que se graba son 226 bytes.');
    expect(textos.at(-1)).toBe(
      '`main` llega a 10 pasos, pero la caja era ruido, así que la huella también lo es.',
    );
    expect(valor(estado, 'caja')).toBe('ruido');
    expect(motor.examinar(estado, 'flash')?.partes).toEqual(['flash/vectores', 'flash/text']);
  });

  it('con una tabla de más, la primera partícula es la tabla', () => {
    const { estado, textos } = historia({ programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES });
    expect(textos.at(-3)).toContain('La caja no ha quedado como la espera `main`.');
    expect(valor(estado, 'caja/0')).toBe('casilla 0, sentido -9');
    expect(valor(estado, 'huella')).toBe('0x1ee2');
  });

  it('dice qué queda sin borrar y qué pasa cuando los bucles no tienen nada que hacer', () => {
    const guion = DEL_CAPITULO.replace('    ceros_fin = .;', '    ceros_fin = ceros_inicio;').replace(
      '    datos_fin = .;',
      '    datos_fin = datos_inicio;',
    );
    const { estado, textos } = historia({ programa: 'caja', guion });
    expect(textos.slice(-3)).toEqual([
      'No hay nada que copiar: `datos_inicio` y `datos_fin` son la misma dirección.',
      'No hay nada que borrar: `ceros_inicio` y `ceros_fin` son la misma dirección.',
      '`pasos` no empieza en 0. No se puede saber cuántos pasos dará `main` ni qué huella dejará.',
    ]);
    expect([valor(estado, 'pasos'), valor(estado, 'huella')]).toEqual(['ruido', 'no se puede saber']);
  });

  it('con 16 KiB inventados, el arranque escribe donde no hay memoria', () => {
    const { textos } = historia({ programa: 'recorrido', guion: DEL_CAPITULO.replace('= 8K', '= 16K') });
    expect(textos.at(-1)).toBe(
      'Al poner a cero, `arrancar` escribe en 0x20002000, donde no hay SRAM. Es un fallo, y `main` no llega a empezar.',
    );
  });

  it('con las instrucciones en la SRAM, no hay nada que ejecutar', () => {
    const guion = DEL_CAPITULO.replace('{ *(.text*) }          > FLASH', '{ *(.text*) } > SRAM AT > FLASH');
    const { estado, textos } = historia({ programa: 'caja', guion });
    expect(textos.at(-1)).toContain('`.text` está en otra');
    expect(valor(estado, 'procesador')).toBe('parado en un fallo');
  });

  it('si `.bss` se mete en `.data`, sus ceros viajan en la flash', () => {
    const guion = DEL_CAPITULO.replace('*(.data*)', '*(.data*) *(.bss*)');
    const { estado, textos } = historia({ programa: 'caja', guion });
    expect(textos).toContain('El programa enlaza sin quejas. Lo que se graba son 268 bytes.');
    expect(valor(estado, 'huella')).toBe('0x3bd5f');
  });

  it('las secciones que van donde no hay memoria se enseñan aparte', () => {
    const guion = DEL_CAPITULO.replace('ORIGIN = 0x20000000', 'ORIGIN = 0x30000000');
    const { estado, textos } = historia({ programa: 'caja', guion });
    expect(motor.piezas(estado)).toEqual(['guion', 'flash', 'sram', 'fuera', 'procesador']);
    expect(motor.examinar(estado, 'fuera')?.partes).toEqual(['fuera/bss']);
    expect(textos.at(-1)).toContain('escribe en 0x30000000, donde no hay SRAM');
  });
});

describe('las acciones del lector', () => {
  const alFinal = historia({ programa: 'caja', guion: DEL_CAPITULO }).estado;

  it('cambiar el guion o el programa vuelve al principio y conserva lo otro', () => {
    const conOtro = motor.reducir(alFinal, { tipo: 'cambiar-guion', guion: SIN_AT }).estado;
    expect(conOtro).toEqual(motor.iniciar({ programa: 'caja', guion: SIN_AT }));
    const conOtroPrograma = motor.reducir(conOtro, { tipo: 'cambiar-programa', programa: 'recorrido' });
    expect(conOtroPrograma.estado).toEqual(motor.iniciar({ programa: 'recorrido', guion: SIN_AT }));
    expect(conOtroPrograma.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Ahora se enlaza el programa que guarda el recorrido.',
    ]);
  });

  it('un guion larguísimo se corta', () => {
    const { estado } = motor.reducir(alFinal, { tipo: 'cambiar-guion', guion: ' '.repeat(9000) });
    expect(estado.configuracion.guion).toHaveLength(4000);
  });

  it('al acabar no queda nada que hacer', () => {
    expect(motor.siguiente(alFinal)).toBeNull();
    const otra = motor.reducir(alFinal, AVANZAR);
    expect(otra.estado).toBe(alFinal);
    expect(otra.sucesos).toEqual([{ hecho: { tipo: 'no-queda-nada' }, piezas: [] }]);
  });

  it('sin nada que grabar, no se graba nada', () => {
    expect(bytesGrabados({ regiones: [], secciones: [], simbolos: [], quejas: [] })).toBe(0);
  });
});

describe('lo que deja sin borrar el arranque', () => {
  const alBorrar = (inicio: string, fin: string): string | undefined =>
    historia({
      programa: 'caja',
      guion: DEL_CAPITULO.replace('ceros_inicio = .;', `ceros_inicio = ${inicio};`).replace(
        'ceros_fin = .;',
        `ceros_fin = ${fin};`,
      ),
    }).textos.at(-2);
  const FALTA = '`pasos` no estaba entre ellos, y sigue con lo que tuviera.';

  it('`pasos` está justo antes de lo que se borra, o justo después', () => {
    expect(alBorrar('. + 4', '.')).toBe(`\`arrancar\` pone a cero 4 bytes desde 0x20000024. ${FALTA}`);
    expect(alBorrar('datos_inicio', 'datos_fin')).toBe(
      `\`arrancar\` pone a cero 32 bytes desde 0x20000000. ${FALTA}`,
    );
  });
});

describe('las reglas que no se pueden romper avisan cuando se rompen', () => {
  const { estado } = historia({ programa: 'caja', guion: DEL_CAPITULO });
  const { enlace, final } = estado;
  if (enlace === null || final === null) throw new Error('el guion del capítulo no ha llegado a `main`');
  const [primera] = enlace.secciones;
  if (primera === undefined) throw new Error('no hay secciones');

  /** Las reglas que no se cumplen, por su lugar en la lista. */
  const rotas = (otro: Partial<Estado>): readonly number[] =>
    motor.invariantes.flatMap(({ seCumple }, lugar) => (seCumple({ ...estado, ...otro }) ? [] : [lugar]));
  const en = (desde: number, tamano: number) => ({ ...primera, vma: desde, tamano });
  const con = (...secciones: readonly (typeof primera)[]): Partial<Estado> => ({
    enlace: { ...enlace, secciones },
    final: null,
  });
  const queja = { clase: 'sin-definir', nombre: 'x' } as const;

  it('al principio y al final se cumplen todas', () => {
    expect(rotas({})).toEqual([]);
    expect(rotas(motor.iniciar(estado.configuracion))).toEqual([]);
  });

  it('dos secciones no comparten direcciones, vayan en el orden que vayan', () => {
    expect(rotas(con(en(100, 8), en(108, 8)))).toEqual([]);
    expect(rotas(con(en(108, 8), en(100, 8)))).toEqual([]);
    expect(rotas(con(en(100, 8), en(107, 8)))).toEqual([0]);
    expect(rotas(con(en(107, 8), en(100, 8)))).toEqual([0]);
  });

  it('con una queja no se graba nada', () => {
    const conQueja = { ...enlace, quejas: [queja] };
    expect(rotas({ enlace: conQueja })).toEqual([1]);
    expect(rotas({ enlace: conQueja, fase: { tipo: 'no-enlaza' } })).toEqual([]);
    expect(rotas({ enlace: conQueja, fase: { tipo: 'colocando', hechas: 1 } })).toEqual([]);
  });

  it('no se da por sabida una huella que depende del ruido', () => {
    const { copia, ceros } = estado.escrito;
    expect(rotas({ escrito: { copia: null, ceros } })).toEqual([2]);
    expect(rotas({ escrito: { copia, ceros: null } })).toEqual([2]);
    expect(rotas({ escrito: { copia: null, ceros: null }, final: { ...final, huella: null } })).toEqual([]);
    // Con media partícula copiada tampoco se sabe.
    const media = copia === null ? null : { ...copia, hasta: copia.hasta - 4 };
    expect(rotas({ escrito: { copia: media, ceros } })).toEqual([2]);
  });
});
