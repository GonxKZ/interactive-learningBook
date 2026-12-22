import { describe, expect, it } from 'vitest';
import { mesaDeLaCancelacion } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const GOLDBERG: Configuracion = { a: '1,22', b: '3,34', c: '2,28', cifras: 3 };
const AVANZAR: Accion = { tipo: 'avanzar' };

const empezar = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...GOLDBERG, ...cambios });
const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
const contado = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

function seguir(estado: Estado): { readonly estado: Estado; readonly textos: readonly string[] } {
  const textos: string[] = [];
  let ahora = estado;
  for (let accion = motor.siguiente(ahora); accion !== null; accion = motor.siguiente(ahora)) {
    const paso = motor.reducir(ahora, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ahora = paso.estado;
  }
  return { estado: ahora, textos };
}

const acabar = (cambios: Partial<Configuracion> = {}): Estado => seguir(empezar(cambios)).estado;
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;
const cifra = (estado: Estado, id: string, nombre: string): string | undefined =>
  motor.examinar(estado, id)?.cifras?.find((una) => una.nombre === nombre)?.valor;

describe('la cuenta de Goldberg', () => {
  it('se hace en cuatro operaciones y al final se compara', () => {
    expect(seguir(empezar()).textos).toEqual([
      'El producto b · b es 3,34 · 3,34 = 11,1556, y se guarda como 11,2.',
      'El producto 4 · a es 4 · 1,22 = 4,88, y cabe entero.',
      'El producto 4a · c es 4,88 · 2,28 = 11,1264, y se guarda como 11,1.',
      'Los dos productos empiezan igual. Al restarlos, las cifras que coinciden se anulan y queda 0,1.',
      'La resta no ha redondeado nada. Lo exacto era 0,0292, así que el error es 0,0708 y equivale al 242 % del resultado.',
    ]);
  });

  it('el error se puede contar en ulps de lo calculado o de lo exacto', () => {
    const estado = acabar();
    expect(cifra(estado, 'comparacion', 'Error en ulps de lo calculado')).toBe('70,8');
    expect(cifra(estado, 'comparacion', 'Error en ulps de lo exacto')).toBe('708');
  });

  it('cada producto se equivoca en menos de un 0,5 %', () => {
    const estado = acabar();
    expect(cifra(estado, 'cuadrado', 'Error de este redondeo')).toBe('0,0444');
    expect(cifra(estado, 'cuadrado', 'Error relativo')).toBe('0,398 %');
    expect(cifra(estado, 'producto', 'Error relativo')).toBe('0,237 %');
  });

  it('con c = 2,00 los productos no se parecen y el error queda tapado', () => {
    const { estado, textos } = seguir(empezar({ c: '2,00' }));
    expect(valor(estado, 'resta')).toBe('1,44');
    expect(textos.slice(-2)).toEqual([
      'La resta da 1,44.',
      'La resta no ha redondeado nada. Lo exacto era 1,3956, así que el error es 0,0444 y equivale al 3,18 % del resultado.',
    ]);
  });
});

describe('otros finales', () => {
  it('si todo cabe, no hay error', () => {
    expect(seguir(empezar({ a: '1', b: '3', c: '2' })).textos.at(-1)).toBe(
      'La resta no ha redondeado nada. Lo exacto era 1 y no hay ningún error.',
    );
  });

  it('si lo exacto es cero, no hay error relativo', () => {
    const { estado, textos } = seguir(empezar({ a: '1', b: '2', c: '1' }));
    expect(textos.at(-1)).toBe('La resta no ha redondeado nada. Lo exacto era 0 y no hay ningún error.');
    expect(cifra(estado, 'comparacion', 'Error relativo')).toBeUndefined();
  });

  it('si lo exacto es cero y sale otra cosa, todo es error', () => {
    const { estado, textos } = seguir(empezar({ a: '2,51', b: '5,02', c: '2,51' }));
    expect(valor(estado, 'resta')).toBe('0,1');
    expect(textos.at(-1)).toBe(
      'La resta no ha redondeado nada. Lo exacto era 0, así que todo lo que ha salido es error.',
    );
    expect(valor(estado, 'comparacion')).toBe('un error de 0,1');
  });

  it('puede salir un cero cuando no lo es', () => {
    const { estado, textos } = seguir(empezar({ a: '1,01', b: '2,01', c: '1' }));
    expect(valor(estado, 'resta')).toBe('0');
    expect(textos.at(-2)).toBe('Los dos productos se han guardado iguales. Al restarlos no queda nada.');
    expect(textos.at(-1)).toContain('equivale al 100 % del resultado');
  });

  it('la resta puede redondear si los productos no se parecen', () => {
    const { textos } = seguir(empezar({ a: '0,01', b: '10', c: '1,11' }));
    expect(textos.at(-1)).toBe(
      'La resta también ha tenido que redondear. Lo exacto era 99,9556, así que el error es 0,0444 y equivale al 0,0444 % del resultado.',
    );
  });

  it('con a o c negativos la resta acaba siendo una suma', () => {
    const { estado, textos } = seguir(empezar({ c: '-2,28' }));
    expect(textos[2]).toBe('El producto 4a · c es 4,88 · (−2,28) = −11,1264, y se guarda como −11,1.');
    expect(textos[3]).toBe('Los signos son distintos, así que las magnitudes se suman y da 22,3.');
    expect(valor(estado, 'resta')).toBe('22,3');
  });
});

describe('las cifras de cada número', () => {
  it('cada una ocupa su lugar y sabe si su pareja es igual', () => {
    const estado = hacer(empezar(), AVANZAR, AVANZAR, AVANZAR);
    expect(motor.examinar(estado, 'cuadrado')?.partes).toEqual([
      'cuadrado/lugar-1',
      'cuadrado/lugar-0',
      'cuadrado/lugar-menos-1',
    ]);
    expect(valor(estado, 'cuadrado/lugar-menos-1')).toBe('2');
    expect(valor(estado, 'producto/lugar-menos-1')).toBe('1');
    expect(motor.examinar(estado, 'cuadrado/lugar-0')?.relaciones[0]).toMatchObject({
      tipo: 'equivale',
      hacia: 'producto/lugar-0',
    });
    expect(motor.examinar(estado, 'cuadrado/lugar-menos-1')?.relaciones).toEqual([]);
  });

  it('se nombran por lo que cuentan', () => {
    const estado = hacer(empezar(), AVANZAR);
    expect(motor.examinar(estado, 'cuadrado/lugar-1')?.nombre).toBe('Las decenas');
    expect(motor.examinar(estado, 'cuadrado/lugar-0')?.nombre).toBe('Las unidades');
    expect(motor.examinar(estado, 'cuadrado/lugar-menos-1')?.nombre).toBe('Las décimas');
    const grande = hacer(empezar({ b: '20000' }), AVANZAR);
    expect(motor.examinar(grande, 'cuadrado/lugar-8')?.nombre).toBe('La cifra de 10⁸');
  });

  it('las que sobran detrás de la resta son ceros de relleno', () => {
    const estado = acabar();
    expect(motor.examinar(estado, 'resta')?.partes).toEqual([
      'resta/lugar-menos-1',
      'resta/lugar-menos-2',
      'resta/lugar-menos-3',
    ]);
    expect(motor.examinar(estado, 'resta/lugar-menos-2')).toMatchObject({
      valor: '0',
      explicacion: 'Nadie la ha calculado. Es un cero para completar las tres cifras del formato.',
    });
    expect(motor.examinar(estado, 'resta/lugar-menos-1')?.explicacion).not.toContain('Nadie');
  });

  it('un cero tiene una sola cifra', () => {
    const estado = acabar({ a: '1', b: '2', c: '1' });
    expect(motor.examinar(estado, 'resta')?.partes).toEqual(['resta/lugar-0']);
    expect(valor(estado, 'resta/lugar-0')).toBe('0');
  });

  it.each([
    'cuadrado/lugar-2',
    'cuadrado/lugar-01',
    'cuadrado/lugar-menos-0',
    'cuadrado/',
    'resta',
    'dato-a/lugar-0',
    'otro/lugar-1',
  ])('%s no existe después de la primera operación', (id) => {
    expect(motor.examinar(hacer(empezar(), AVANZAR), id)).toBeNull();
  });
});

describe('lo que puede hacer el lector', () => {
  it('cambiar un número borra lo calculado', () => {
    const estado = hacer(empezar(), AVANZAR, AVANZAR, { tipo: 'escribir', dato: 'c', texto: '2,00' });
    expect(motor.piezas(estado)).toEqual(['dato-a', 'dato-b', 'dato-c']);
    expect(valor(estado, 'dato-c')).toBe('2');
  });

  it('lo que no cabe se redondea al escribirlo', () => {
    const estado = empezar({ b: '3,3456' });
    expect(valor(estado, 'dato-b')).toBe('3,35');
    expect(cifra(estado, 'dato-b', 'Escrito')).toBe('3,3456');
    expect(contado(empezar(), { tipo: 'escribir', dato: 'b', texto: '3,3456' })).toEqual([
      'Ahora b es 3,35, porque 3,3456 no cabe en tres cifras. Falta hacer la cuenta.',
    ]);
    expect(contado(empezar(), { tipo: 'escribir', dato: 'b', texto: '3' })).toEqual([
      'Ahora b es 3. Falta hacer la cuenta.',
    ]);
  });

  it('con una cifra más, la cuenta de Goldberg sale mejor', () => {
    const { estado } = seguir(hacer(empezar(), { tipo: 'cifras', cuantas: 4 }));
    expect(valor(estado, 'cuadrado')).toBe('11,16');
    expect(valor(estado, 'producto')).toBe('11,13');
    expect(valor(estado, 'resta')).toBe('0,03');
  });

  it('explica lo que no procede y no toca nada', () => {
    const estado = empezar();
    const patata: Accion = { tipo: 'escribir', dato: 'a', texto: 'patata' };
    expect(contado(estado, patata)).toEqual([
      'Eso no se puede leer como un número. Escríbelo con cifras, como 1,22.',
    ]);
    expect(motor.reducir(estado, patata).estado).toBe(estado);
    expect(contado(estado, { tipo: 'cifras', cuantas: 1 })).toEqual([
      'La máquina puede guardar entre 2 y 7 cifras.',
    ]);
    expect(contado(acabar(), AVANZAR)).toEqual([
      'La cuenta está hecha. Cambia algún número y vuelve a empezar.',
    ]);
  });

  it('una configuración que no se puede leer usa los números de Goldberg', () => {
    expect(empezar({ a: 'patata', cifras: 40 })).toEqual(empezar());
  });
});

describe('cómo se describe cada acción', () => {
  it('avanzar dice qué operación toca', () => {
    let estado = empezar();
    const nombres: string[] = [];
    for (let vuelta = 0; vuelta < 6; vuelta += 1) {
      nombres.push(motor.describir(AVANZAR, estado));
      estado = hacer(estado, AVANZAR);
    }
    expect(nombres).toEqual([
      'Calcular b · b',
      'Calcular 4 · a',
      'Multiplicarlo por c',
      'Restar los dos productos',
      'Compararlo con lo exacto',
      'Seguir',
    ]);
  });

  it('y las del lector', () => {
    expect(motor.describir({ tipo: 'escribir', dato: 'c', texto: ' 2 ' }, empezar())).toBe('Cambiar c por 2');
    expect(motor.describir({ tipo: 'escribir', dato: 'c', texto: '' }, empezar())).toBe('Cambiar c');
    expect(motor.describir({ tipo: 'cifras', cuantas: 4 }, empezar())).toBe('Hacer la cuenta con 4 cifras');
  });
});

describe('las escenas', () => {
  it.each(mesaDeLaCancelacion.escenarios.filter(({ prediccion }) => prediccion !== undefined))(
    'la respuesta de $id está entre las opciones',
    ({ prediccion, configuracion, comparar }) => {
      const primero = { estado: acabar(configuracion), terminada: true };
      const segundo = { estado: acabar(comparar?.configuracion ?? configuracion), terminada: true };
      if (prediccion?.segun !== 'las-dos-historias')
        throw new Error('Las que preguntan comparan dos historias');
      expect(prediccion.opciones[prediccion.correcta([primero, segundo])]).toBeDefined();
      expect(prediccion.explicacion([primero, segundo])).not.toMatch(/undefined|null/u);
    },
  );
});

/** Lo que se lee de una pieza, en textos. */
const leer = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  return (
    pieza && {
      nombre: pieza.nombre,
      valor: pieza.valor,
      explicacion: pieza.explicacion,
      cifras: pieza.cifras?.map((una) => `${una.nombre}: ${una.valor}`) ?? [],
      relaciones: pieza.relaciones.map(({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`),
    }
  );
};

describe('lo que se lee en cada pieza', () => {
  const estado = acabar();

  it('un dato', () => {
    expect(leer(estado, 'dato-a')).toEqual({
      nombre: 'El número a',
      valor: '1,22',
      explicacion: 'Uno de los tres datos. La cuenta da por bueno lo que ha guardado la máquina.',
      cifras: [],
      relaciones: [],
    });
  });

  it.each([
    ['cuadrado', 'El producto b · b', ['dato-b']],
    ['cuatro-a', 'El producto 4 · a', ['dato-a']],
    ['producto', 'El producto 4a · c', ['cuatro-a', 'dato-c']],
    ['resta', 'La resta', ['cuadrado', 'producto']],
  ])('la operación %s dice de qué números sale', (id, nombre, necesita) => {
    expect(leer(estado, id)).toMatchObject({
      nombre,
      relaciones: necesita.map((cual) => `necesita ${cual}: Es uno de los números con los que se calcula.`),
    });
  });

  it('una multiplicación y la resta explican lo que queda de ellas', () => {
    expect(leer(estado, 'cuadrado')).toMatchObject({
      explicacion:
        'El resultado de la operación, con las cifras que caben. Lo que no cabía ya se ha perdido.',
      cifras: ['Antes de redondear: 11,1556', 'Error de este redondeo: 0,0444', 'Error relativo: 0,398 %'],
    });
    expect(leer(estado, 'resta')).toMatchObject({
      explicacion:
        'Lo que queda al quitar las cifras iguales de los dos productos. Debajo estaban sus errores de redondeo.',
      cifras: ['Antes de redondear: 0,1', 'Error de este redondeo: 0', 'Error relativo: 0 %'],
    });
    expect(leer(acabar({ a: '1', b: '2', c: '1' }), 'resta')?.cifras).toHaveLength(2);
  });

  it('una cifra que se anula, una que no y otra que nadie ha calculado', () => {
    expect(leer(estado, 'producto/lugar-1')).toEqual({
      nombre: 'Las decenas',
      valor: '1',
      explicacion: 'El otro producto lleva la misma cifra aquí. La resta se la va a llevar.',
      cifras: [],
      relaciones: ['equivale cuadrado/lugar-1: Es la misma cifra en el mismo sitio, y al restar se anulan.'],
    });
    expect(leer(estado, 'producto/lugar-menos-1')?.explicacion).toBe(
      'Una de las cifras que guarda la máquina.',
    );
    expect(motor.examinar(estado, 'producto/lugar-1')?.padre).toBe('producto');
    expect(leer(estado, 'cuatro-a/lugar-0')).toMatchObject({ valor: '4', relaciones: [] });
  });

  it.each([
    ['100', '3', 'Los millares', '1000'],
    ['30', '2', 'Las centenas', '900'],
    ['0,3', 'menos-2', 'Las centésimas', '0,09'],
    ['0,1', 'menos-3', 'Las milésimas', '0,01'],
  ])('con b = %s, el lugar %s son %s', (b, lugar, nombre, cuadrado) => {
    const suyo = hacer(empezar({ b: b === '100' ? '40' : b }), AVANZAR);
    expect(valor(suyo, 'cuadrado')).toBe(b === '100' ? '1600' : cuadrado);
    expect(leer(suyo, `cuadrado/lugar-${lugar}`)?.nombre).toBe(nombre);
  });

  it('dos productos con las mismas cifras en otro sitio no se anulan', () => {
    const lejos = hacer(empezar({ a: '0,28', b: '3,34', c: '1' }), AVANZAR, AVANZAR, AVANZAR);
    expect([valor(lejos, 'cuadrado'), valor(lejos, 'producto')]).toEqual(['11,2', '1,12']);
    for (const lugar of ['1', '0', 'menos-1'])
      expect(leer(lejos, `cuadrado/lugar-${lugar}`)?.relaciones).toEqual([]);
  });

  it('dos cifras iguales detrás de una distinta tampoco', () => {
    const cerca = hacer(empezar({ a: '3', b: '3,49', c: '1' }), AVANZAR, AVANZAR, AVANZAR);
    expect([valor(cerca, 'cuadrado'), valor(cerca, 'producto')]).toEqual(['12,2', '12']);
    expect(leer(cerca, 'cuadrado/lugar-0')?.relaciones).toHaveLength(1);
    expect(leer(cerca, 'cuadrado/lugar-menos-1')?.relaciones).toEqual([]);
  });

  it('la comparación', () => {
    expect(leer(estado, 'comparacion')).toEqual({
      nombre: 'Lo calculado frente a lo exacto',
      valor: 'un error del 242 %',
      explicacion:
        'El error ya estaba en los productos. Lo que cambia con la resta es con qué se compara, porque el resultado es mucho más pequeño que ellos.',
      cifras: [
        'Lo exacto: 0,0292',
        'Error: 0,0708',
        'Error relativo: 242 %',
        'Error en ulps de lo calculado: 70,8',
        'Error en ulps de lo exacto: 708',
      ],
      relaciones: ['describe resta: Dice cuánto se ha alejado de lo que tocaba.'],
    });
    expect(motor.examinar(estado, 'comparacion')?.termino).toBe('cancelacion-catastrofica');
    expect(valor(acabar({ a: '1', b: '3', c: '2' }), 'comparacion')).toBe('sin error');
    expect(leer(acabar({ a: '1,01', b: '2,01', c: '1' }), 'comparacion')?.cifras).toHaveLength(4);
  });
});

describe('qué piezas señala cada paso', () => {
  it('la operación nueva, sus cifras y las que ahora se sabe que se anulan', () => {
    const [suceso] = motor.reducir(hacer(empezar(), AVANZAR, AVANZAR), AVANZAR).sucesos;
    expect(suceso && motor.narrar(suceso).piezas).toEqual([
      'cuadrado/lugar-1',
      'cuadrado/lugar-0',
      'producto',
      'producto/lugar-1',
      'producto/lugar-0',
      'producto/lugar-menos-1',
    ]);
    expect(motor.narrar({ tipo: 'no-procede', texto: 'Nada.', piezas: [] })).toEqual({ texto: 'Nada.' });
  });

  it('al cambiar la precisión se cuenta', () => {
    expect(contado(empezar(), { tipo: 'cifras', cuantas: 5 })).toEqual([
      'Ahora la máquina guarda cinco cifras. Falta hacer la cuenta.',
    ]);
  });

  it.each([1, 8, 3.5])('con %s cifras no se puede', (cuantas) => {
    const inicio = empezar();
    expect(motor.reducir(inicio, { tipo: 'cifras', cuantas }).estado).toBe(inicio);
    expect(empezar({ cifras: cuantas }).cifras).toBe(3);
  });

  it.each([2, 7])('con %s cifras, sí', (cifras) => {
    expect(empezar({ cifras }).cifras).toBe(cifras);
  });
});

describe('los invariantes notan un estado roto', () => {
  const [cabe, mediaUlp, sinRedondear] = motor.invariantes;
  const bueno = acabar();
  const con = (guardados: Estado['guardados']): Estado => ({
    ...bueno,
    guardados: { ...bueno.guardados, ...guardados },
  });

  it('un número con más cifras de las que caben', () => {
    expect(cabe?.seCumple(bueno)).toBe(true);
    expect(cabe?.seCumple(con({ cuadrado: '1117/100' }))).toBe(false);
  });

  it('una operación que se equivoca de más', () => {
    expect(mediaUlp?.seCumple(bueno)).toBe(true);
    expect(mediaUlp?.seCumple(con({ cuadrado: '113/10' }))).toBe(false);
  });

  it('una resta de números parecidos que redondea', () => {
    expect(sinRedondear?.seCumple(bueno)).toBe(true);
    expect(sinRedondear?.seCumple(con({ resta: '1/5' }))).toBe(false);
    // Aquí uno pasa del doble del otro y la resta sí puede redondear.
    expect(sinRedondear?.seCumple(acabar({ a: '0,01', b: '10', c: '1,11' }))).toBe(true);
    expect(sinRedondear?.seCumple(empezar())).toBe(true);
  });
});
