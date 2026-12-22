import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../../laboratorios/nucleo/historias.ts';
import instrumento, { mesaDelTipoEfectivo } from './instrumento.ts';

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
