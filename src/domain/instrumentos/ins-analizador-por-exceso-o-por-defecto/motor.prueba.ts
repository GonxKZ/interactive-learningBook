import { describe, expect, it } from 'vitest';
import type { IdPolitica } from './analizador.ts';
import { caminoQueLeHaceAvisar, evaluar, IDS_DE_POLITICA, POLITICAS } from './analizador.ts';
import { BATERIA } from './bateria.ts';
import type { Accion } from './motor.ts';
import { motor } from './motor.ts';

const buscar = (id: string) => {
  const funcion = BATERIA.find((una) => una.id === id);
  if (funcion === undefined) throw new Error(`falta ${id}`);
  return funcion;
};
const mirar = (funcion: string): Accion => ({ tipo: 'mirar', funcion });
const contar = (politica: IdPolitica, funcion: string): string => {
  const { sucesos } = motor.reducir(motor.iniciar({ politica }), mirar(funcion));
  return sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
};
function deSeguido(politica: IdPolitica) {
  let estado = motor.iniciar({ politica });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

describe('el camino que hace avisar', () => {
  it('en abrigo es el que contesta dos cosas a la misma pregunta', () => {
    expect(caminoQueLeHaceAvisar('todos-los-caminos', buscar('abrigo'))).toEqual([
      { tipo: 'si', pregunta: 'grados < 15', cumple: false },
      { tipo: 'si', pregunta: 'grados < 15', cumple: true },
    ]);
    expect(caminoQueLeHaceAvisar('compara-condiciones', buscar('abrigo'))).toBeNull();
  });

  it('cuenta también con que la otra función no escriba nada', () => {
    expect(caminoQueLeHaceAvisar('todos-los-caminos', buscar('termometro'))).toEqual([
      { tipo: 'presta', a: 'medir' },
    ]);
  });

  it('quien no mira caminos no tiene ninguno que enseñar', () => {
    expect(caminoQueLeHaceAvisar('avisa-siempre', buscar('abrigo'))).toBeNull();
    expect(caminoQueLeHaceAvisar('una-ejecucion', buscar('propina'))).toBeNull();
  });
});

describe('lo que se cuenta de cada función', () => {
  it('un falso positivo, con el camino que lo ha engañado', () => {
    expect(contar('todos-los-caminos', 'abrigo')).toBe(
      'Avisa de `abrigo`, que está bien. Es un falso positivo. Ha contado con un camino que no recorre ninguna entrada, en el que no se cumple `grados < 15` y después se cumple `grados < 15`.',
    );
    expect(contar('todos-los-caminos', 'termometro')).toBe(
      'Avisa de `termometro`, que está bien. Es un falso positivo. Ha contado con un camino que no existe, en el que `medir` no escribe nada.',
    );
    expect(contar('avisa-siempre', 'abrigo')).toBe('Avisa de `abrigo`, que está bien. Es un falso positivo.');
  });

  it('un falso negativo, con la entrada que falla', () => {
    expect(contar('una-ejecucion', 'descuento')).toBe(
      'Calla ante `descuento`, que falla con `edad = 18`. Es un falso negativo.',
    );
    expect(contar('una-ejecucion', 'tarifa')).toBe(
      'Calla ante `tarifa`, que falla con `dia = 0` y `hora = 22`. Es un falso negativo.',
    );
    expect(contar('calla-siempre', 'termometro-roto')).toBe(
      'Calla ante `termometro_2`, que falla siempre. Es un falso negativo.',
    );
  });

  it('los aciertos, y por qué lo son', () => {
    expect(contar('todos-los-caminos', 'descuento')).toBe(
      'Avisa de `descuento`, y acierta. Con `edad = 18` usa `euros` sin valor.',
    );
    expect(contar('calla-siempre', 'puntos')).toBe(
      'Calla ante `puntos`, y acierta. Ninguna entrada la hace usar `total` sin valor.',
    );
    expect(contar('calla-siempre', 'termometro')).toBe(
      'Calla ante `termometro`, y acierta. Nunca usa `lectura` sin valor.',
    );
  });
});

describe('las doce de seguido', () => {
  it.each(IDS_DE_POLITICA)('con «%s» salen los errores que da la cuenta entera', (politica) => {
    const estado = deSeguido(politica);
    const { falsosPositivos, falsosNegativos } = evaluar(politica, BATERIA);
    const errores = (cuantos: number, clase: string) =>
      `${cuantos} ${cuantos === 1 ? `falso ${clase}` : `falsos ${clase}s`}`;
    expect(motor.examinar(estado, 'cuenta')?.valor).toBe(
      `${errores(falsosPositivos.length, 'positivo')} y ${errores(falsosNegativos.length, 'negativo')}`,
    );
    expect(estado.juicios.map(({ id }) => id)).toEqual(BATERIA.map(({ id }) => id));
  });

  it('se puede empezar por la que uno quiera, y no se mira dos veces', () => {
    const { estado } = motor.reducir(motor.iniciar({ politica: 'solo-seguro' }), mirar('propina'));
    expect(motor.siguiente(estado)).toEqual(mirar('abrigo'));
    const otra = motor.reducir(estado, mirar('propina'));
    expect(otra.estado).toBe(estado);
    expect(otra.sucesos).toEqual([{ tipo: 'ya-mirada', funcion: 'propina' }]);
    expect(motor.reducir(estado, mirar('ninguna')).sucesos).toEqual([
      { tipo: 'no-existe', funcion: 'ninguna' },
    ]);
  });
});

describe('las piezas', () => {
  it('una función no dice si falla hasta que se la mira', () => {
    const antes = motor.iniciar({ politica: 'todos-los-caminos' });
    expect(motor.examinar(antes, 'funcion-descuento')?.valor).toBe('sin mirar');
    expect(motor.examinar(antes, 'funcion-descuento')?.explicacion).toBe(
      'Recibe `edad`, de 0 a 99. La variable que puede quedarse sin valor es `euros`.',
    );
    const { estado } = motor.reducir(antes, mirar('descuento'));
    expect(motor.examinar(estado, 'funcion-descuento')?.valor).toBe('avisa, y falla');
  });

  it('se llega a cada línea', () => {
    const estado = motor.iniciar({ politica: 'todos-los-caminos' });
    const lineas = motor.examinar(estado, 'funcion-propina')?.partes ?? [];
    expect(lineas.map((id) => motor.examinar(estado, id)?.valor)).toEqual([
      '`int propina(int cuenta) {`',
      '`    int euros;`',
      '`    return euros;`',
      '`}`',
    ]);
  });

  it('el analizador dice qué error no puede cometer', () => {
    const explicar = (politica: IdPolitica) =>
      motor.examinar(motor.iniciar({ politica }), 'analizador')?.explicacion;
    expect(explicar('todos-los-caminos')).toBe(
      `${POLITICAS['todos-los-caminos'].explicacion} Aproxima por exceso, así que no tendrá falsos negativos con ninguna función como estas, de una sola variable y sin bucles.`,
    );
    expect(explicar('solo-seguro')).toContain('Aproxima por defecto');
    expect(explicar('se-fia-de-las-llamadas')).toBe(
      `${POLITICAS['se-fia-de-las-llamadas'].explicacion} Puede equivocarse hacia los dos lados.`,
    );
  });
});
