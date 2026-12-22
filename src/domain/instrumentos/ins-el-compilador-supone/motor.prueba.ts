import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../../laboratorios/nucleo/historias.ts';
import instrumento, { mesaDelCompilador } from './instrumento.ts';
import { compilar } from './reglas.ts';

const { motor, escenarios } = mesaDelCompilador;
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

describe('la traducción, sentencia a sentencia', () => {
  it('después de la primera sabe que *a vale 1, y con un float lo sigue sabiendo', () => {
    let estado = motor.iniciar(escena('float').configuracion);
    ({ estado } = motor.reducir(estado, { clase: 'avanzar' }));
    expect(estado.sabe).toBe(1);
    ({ estado } = motor.reducir(estado, { clase: 'avanzar' }));
    expect(estado.sabe).toBe(1);
  });

  it('con un unsigned deja de saberlo en la segunda', () => {
    let estado = motor.iniciar(escena('unsigned').configuracion);
    for (let paso = 0; paso < 2; paso += 1) ({ estado } = motor.reducir(estado, { clase: 'avanzar' }));
    expect(estado.sabe).toBeNull();
  });

  it('acaba devolviendo lo mismo que dicen las reglas en todas las escenas', () => {
    for (const escenario of escenarios) {
      const { estado, terminada } = historiaDe(escenario);
      expect(terminada).toBe(true);
      expect(estado.devuelve).toBe(compilar(estado.programa).devuelve);
      expect(estado.x).toBe(0);
    }
  });

  it('sigue igual si se le pide avanzar cuando ya ha terminado', () => {
    const { estado } = historiaDe(escena('float'));
    const otra = motor.reducir(estado, { clase: 'avanzar' });
    expect(otra.estado).toBe(estado);
    expect(otra.sucesos).toHaveLength(1);
  });

  it('anuncia lo que va a hacer con cada sentencia', () => {
    const estados = historiaDe(escena('float'));
    expect(estados.terminada).toBe(true);
    let estado = motor.iniciar(escena('float').configuracion);
    const anuncios: string[] = [];
    while (motor.siguiente(estado) !== null) {
      anuncios.push(motor.describir({ clase: 'avanzar' }, estado));
      ({ estado } = motor.reducir(estado, { clase: 'avanzar' }));
    }
    expect(anuncios).toEqual([
      'Traduce `*a = 1;`',
      'Traduce `*b = (float){0};`',
      'Traduce `return *a;`',
      'Ejecuta la función con los dos punteros iguales',
    ]);
  });
});

describe('las piezas', () => {
  it('cada una se puede examinar y se relaciona con otras que existen', () => {
    for (const escenario of escenarios) {
      const { estado } = historiaDe(escenario);
      const ids = motor.piezas(estado);
      const todas = new Set(ids.flatMap((id) => [id, ...(motor.examinar(estado, id)?.partes ?? [])]));
      for (const id of todas) {
        const pieza = motor.examinar(estado, id);
        expect(pieza?.id).toBe(id);
        for (const { hacia } of pieza?.relaciones ?? []) expect(todas).toContain(hacia);
      }
    }
  });

  it('la instrucción que lee desaparece cuando el compilador se la ahorra', () => {
    expect(motor.examinar(historiaDe(escena('float')).estado, 'lectura')).toBeNull();
    expect(motor.examinar(historiaDe(escena('unsigned')).estado, 'lectura')).not.toBeNull();
  });
});

it('los invariantes se cumplen y se registra con su nombre', () => {
  for (const escenario of escenarios) {
    const { estado } = historiaDe(escenario);
    for (const { seCumple } of motor.invariantes) expect(seCumple(estado)).toBe(true);
  }
  expect(instrumento.usar(({ motor: { id } }) => id)).toBe('ins-el-compilador-supone');
});
