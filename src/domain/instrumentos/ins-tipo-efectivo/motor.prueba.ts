import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../../laboratorios/nucleo/historias.ts';
import instrumento, { mesaDelTipoEfectivo } from './instrumento.ts';
import { VISTAS } from './memoria.ts';
import type { Operacion, Sitio } from './memoria.ts';
import { sentenciaDe } from './motor.ts';

const { motor, escenarios, ficha } = mesaDelTipoEfectivo;
const escena = (id: string) => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay escena «${id}»`);
  return encontrada;
};

/** La historia que ocurre si nadie interviene. Las de aquí caben de sobra en cien estados. */
const historiaDe = (escenario: ReturnType<typeof escena>) => {
  const historia = historiaPropia(motor, escenario, 100);
  if (historia === null) throw new Error(`«${escenario.id}» no termina`);
  return historia;
};
const final = (id: string) => historiaDe(escena(id)).estado;

describe('las escenas', () => {
  it('todas terminan dentro de su horizonte', () => {
    for (const escenario of escenarios) expect(historiaDe(escenario).terminada).toBe(true);
  });

  it('en «pedida» se reutiliza la memoria sin romper nada', () => {
    const { memoria } = final('pedida');
    expect(memoria.primeraRota).toBeNull();
    expect(memoria.efectivo).toBe('float');
  });

  it('en «declarada» se rompe la regla en la primera escritura', () => {
    expect(final('declarada').memoria.primeraRota).toBe(0);
  });

  it('en «copiada», la copia pasa y la lectura de después no', () => {
    expect(final('copiada').memoria.accesos.map(({ permiso }) => permiso.permitido)).toEqual([true, false]);
  });

  it('en «mensaje», leer como int un array de bytes rompe la regla', () => {
    expect(final('mensaje').memoria.accesos.at(-1)?.permiso.permitido).toBe(false);
  });
});

describe('las piezas', () => {
  it('todas las que nombra se pueden examinar, y sus partes también', () => {
    for (const escenario of escenarios) {
      const { estado } = historiaDe(escenario);
      const pendientes = [...motor.piezas(estado)];
      const vistas = new Set<string>();
      for (const id of pendientes) {
        const pieza = motor.examinar(estado, id);
        if (pieza === null) throw new Error(`No se puede examinar «${id}»`);
        vistas.add(id);
        for (const parte of pieza.partes) {
          expect(motor.examinar(estado, parte)?.padre).toBe(id);
          pendientes.push(parte);
        }
      }
      for (const id of vistas) {
        for (const { hacia } of motor.examinar(estado, id)?.relaciones ?? []) expect(vistas).toContain(hacia);
      }
    }
  });

  it('una pieza que no existe es null', () => {
    expect(motor.examinar(motor.iniciar(escena('pedida').configuracion), 'nada')).toBeNull();
  });

  it('el tipo efectivo de la memoria recién pedida dice que no tiene', () => {
    expect(motor.examinar(motor.iniciar(escena('pedida').configuracion), 'tipo-efectivo')?.valor).toBe(
      'ninguno',
    );
  });
});

describe('lo que cuenta', () => {
  it('cada acción se anuncia antes de hacerla, y distingue el tipo', () => {
    const inicial = motor.iniciar(escena('libre').configuracion);
    expect(motor.describir({ clase: 'escribir', como: 'int', valor: 7 }, inicial)).toBe(
      'Escribe 7 como `int`',
    );
    expect(motor.describir({ clase: 'leer', como: 'unsigned-char' }, inicial)).toBe(
      'Lee los bytes con `unsigned char`',
    );
    expect(motor.describir({ clase: 'copiar', desde: 'float', valor: 2.5 }, inicial)).toBe(
      'Copia con `memcpy` un `float` que vale 2,5',
    );
  });

  it('cada acceso se narra con su permiso', () => {
    const inicial = motor.iniciar(escena('libre').configuracion);
    const { estado, sucesos } = motor.reducir(inicial, { clase: 'escribir', como: 'int', valor: 7 });
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')).toContain('pasa a ser `int`');
    const despues = motor.reducir(estado, { clase: 'leer', como: 'float' });
    expect(despues.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')).toContain(
      'comportamiento indefinido',
    );
  });

  /** Lo que se lee después de hacer cada operación, una detrás de otra. */
  const relato = (sitio: Sitio, operaciones: readonly Operacion[]) => {
    let estado = motor.iniciar({ sitio, guion: [] });
    const textos = operaciones.map((operacion) => {
      const paso = motor.reducir(estado, operacion);
      ({ estado } = paso);
      return paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
    });
    return { estado, textos };
  };
  const PEDIDO: Sitio = { clase: 'pedido' };
  const ENTERO: Sitio = { clase: 'declarado', tipo: 'int' };

  it('en memoria de malloc, una escritura vale porque pone su tipo, y no porque coincida', () => {
    const { textos, estado } = relato(PEDIDO, [
      { clase: 'escribir', como: 'int', valor: 7 },
      { clase: 'escribir', como: 'float', valor: 2.5 },
      { clase: 'escribir', como: 'float', valor: 1 },
    ]);
    expect(textos.slice(1)).toEqual([
      '`*(float *)sitio = 2.5f;` está permitido: el objeto no tiene tipo declarado y toma el de quien escribe. El tipo efectivo pasa a ser `float`.',
      '`*(float *)sitio = 1.0f;` está permitido: el objeto no tiene tipo declarado y toma el de quien escribe. El tipo efectivo sigue siendo `float`.',
    ]);
    expect(motor.examinar(estado, 'acceso-1')?.explicacion).toContain('toma el de quien escribe');
  });

  it('en una variable, la escritura vale porque coincide', () => {
    const { textos } = relato(ENTERO, [{ clase: 'escribir', como: 'int', valor: 7 }]);
    expect(textos).toEqual([
      '`*(int *)&n = 7;` está permitido: es el mismo tipo. El tipo efectivo sigue siendo `int`.',
    ]);
  });

  it('la copia no pide más bytes de los que mide lo que copia', () => {
    for (const desde of VISTAS) {
      expect(sentenciaDe({ clase: 'copiar', desde, valor: 1 }, PEDIDO)).toContain(
        'memcpy(sitio, &otro, sizeof otro);',
      );
    }
    expect(
      sentenciaDe({ clase: 'copiar', desde: 'int', valor: 1 }, { clase: 'declarado', tipo: 'unsigned-char' }),
    ).toContain('memcpy(n, &otro, sizeof otro);');
  });

  it('distingue la memoria en la que nadie ha escrito de la que solo tiene caracteres', () => {
    const tipo = (operaciones: readonly Operacion[]) =>
      motor.examinar(relato(PEDIDO, operaciones).estado, 'tipo-efectivo')?.explicacion;
    expect(tipo([])).toContain('Todavía no ha escrito nadie');
    expect(tipo([{ clase: 'leer', como: 'int' }])).toContain('Todavía no ha escrito nadie');
    expect(tipo([{ clase: 'escribir', como: 'unsigned-char', valor: 1 }])).toContain(
      'escribir como carácter no se lo pone',
    );
  });

  it('después de un acceso indefinido recuerda dónde se rompió el programa', () => {
    const { textos } = relato(ENTERO, [
      { clase: 'leer', como: 'unsigned-char' },
      { clase: 'escribir', como: 'float', valor: 0 },
      { clase: 'leer', como: 'float' },
      { clase: 'leer', como: 'int' },
    ]);
    const aviso = 'Pero el programa dejó de estar definido en el acceso 2.';
    expect(textos.map((texto) => texto.endsWith(aviso))).toEqual([false, false, false, true]);
  });

  it('los invariantes se cumplen en todas las escenas', () => {
    for (const escenario of escenarios) {
      const { estado } = historiaDe(escenario);
      for (const { seCumple } of motor.invariantes) expect(seCumple(estado)).toBe(true);
    }
  });

  it('se registra con su ficha', () => {
    expect(instrumento.ficha).toBe(ficha);
    expect(instrumento.usar(({ motor: { id } }) => id)).toBe('ins-tipo-efectivo');
  });
});
