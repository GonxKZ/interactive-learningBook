import { describe, expect, it } from 'vitest';
import { mesaDelDobleDespacho } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDelDobleDespacho;
const SIGUE: Accion = { tipo: 'sigue' };
const CON: Configuracion = {
  manera: 'visitante',
  operacion: 'evalua',
  conNegada: false,
  conCuenta: false,
  porLlegar: null,
};

const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const entera = (configuracion: Configuracion) => {
  let pasos = 0;
  let estado = motor.iniciar(configuracion);
  while (motor.siguiente(estado) !== null) {
    ({ estado } = motor.reducir(estado, SIGUE));
    pasos++;
  }
  return { estado, pasos };
};

describe('la cuenta, salto a salto', () => {
  it('con el visitante son dos por nodo: el primero elige la fila y el segundo, la columna', () => {
    const { textos } = hacer(CON, SIGUE, SIGUE);
    expect(textos).toEqual([
      'Primer salto. `acepta` es virtual, y el `*` es un `Binaria`. Ya se sabe la fila.',
      'Segundo salto. `visita` también es virtual, y quien visita es un `Evalua`. Se llega a lo que hace con un `Binaria`.',
    ]);
  });

  it.each([
    ['en-cada-clase', 7, 'un salto', '7 saltos'],
    ['visitante', 14, '2 saltos', '14 saltos'],
    ['variante', 7, 'ningún salto', 'ningún salto'],
  ] as const)('«%s» acaba en %s pasos', (manera, pasos, porNodo, enTotal) => {
    const acabada = entera({ ...CON, manera });
    expect(acabada.pasos).toBe(pasos);
    expect(motor.examinar(acabada.estado, 'saltos')?.valor).toBe(enTotal);
    expect(motor.examinar(acabada.estado, `manera/${manera}`)?.valor).toBe(`${porNodo} por nodo`);
    expect(motor.examinar(acabada.estado, 'resultado')?.valor).toBe('−3');
  });

  it('acabada, seguir no hace nada y se dice así', () => {
    const { estado } = entera({ ...CON, manera: 'variante' });
    expect(motor.describir(SIGUE, estado)).toBe('La cuenta ya está entera');
    expect(motor.reducir(estado, SIGUE).estado).toEqual(estado);
  });

  it('cada operación deja lo suyo', () => {
    const sale = (operacion: Configuracion['operacion']) =>
      motor.examinar(entera({ ...CON, operacion, conCuenta: true }).estado, 'resultado')?.valor;
    expect([sale('evalua'), sale('escribe'), sale('cuenta')]).toEqual([
      '−3',
      '`((1 + x) * (3 - 4))`',
      '7 nodos',
    ]);
  });

  it('un signo está esperando hasta que acaban sus dos lados', () => {
    const { estado } = hacer({ ...CON, manera: 'variante' }, SIGUE, SIGUE, SIGUE);
    const valores = [0, 1, 2, 3].map((sitio) => motor.examinar(estado, `nodo-${sitio}`)?.valor);
    expect(valores).toEqual([
      'esperando a sus dos lados',
      'esperando a sus dos lados',
      'vale 1',
      'por llegar',
    ]);
  });
});

describe('añadir algo', () => {
  it('una clase con el visitante obliga a abrir todas las operaciones', () => {
    const { estado, textos } = hacer(CON, { tipo: 'amplia', con: 'clase' });
    expect(textos).toEqual([
      'Llega una clase de nodo nueva, `Negada`, para el signo menos de delante. Hay que abrir `Evalua` y `Escribe`. Hasta que se añada en todos no compila, y el compilador dice dónde falta.',
    ]);
    expect(motor.examinar(estado, 'operacion/evalua')?.valor).toBe('hay que abrirlo');
    expect(motor.examinar(estado, 'clase/negada')?.valor).toBe('una fila');
  });

  it('una operación con funciones virtuales obliga a abrir todas las clases', () => {
    const { textos } = hacer({ ...CON, manera: 'en-cada-clase' }, { tipo: 'amplia', con: 'operacion' });
    expect(textos[0]).toContain('Hay que abrir `Numero`, `Variable` y `Binaria`.');
  });

  it('si está por llegar, llega en el primer paso y después sigue la cuenta', () => {
    const POR_LLEGAR: Configuracion = { ...CON, manera: 'en-cada-clase', porLlegar: 'operacion' };
    expect(motor.describir(SIGUE, motor.iniciar(POR_LLEGAR))).toBe('Añade `Cuenta`');
    const { estado, textos } = hacer(POR_LLEGAR, SIGUE, SIGUE);
    expect(textos[0]).toMatch(/^Se pide otra operación, `Cuenta`/u);
    expect(estado).toMatchObject({ conCuenta: true, porLlegar: null, llegados: 1 });
    const antes = hacer(POR_LLEGAR, { tipo: 'amplia', con: 'operacion' }, SIGUE).estado;
    expect(antes).toMatchObject({ conCuenta: true, porLlegar: null, llegados: 1 });
  });

  it('se puede quitar, y entonces no hay nada que abrir', () => {
    const dosVeces: readonly Accion[] = [
      { tipo: 'amplia', con: 'operacion' },
      { tipo: 'amplia', con: 'operacion' },
    ];
    const { estado, textos } = hacer(CON, ...dosVeces);
    expect(textos.at(-1)).toBe('Se quita `Cuenta`.');
    expect(estado).toEqual(motor.iniciar(CON));
    expect(motor.examinar(estado, 'operacion/cuenta')).toBeNull();
  });

  it('al cambiar de manera sigue estando lo añadido, y la cuenta empieza otra vez', () => {
    const { estado } = hacer(
      CON,
      SIGUE,
      { tipo: 'amplia', con: 'clase' },
      { tipo: 'manera', manera: 'en-cada-clase' },
    );
    expect(estado).toMatchObject({ conNegada: true, llegados: 0, aMedias: false });
    expect(motor.examinar(estado, 'casillas')?.valor).toBe('no hay que abrir ningún archivo');
  });
});
