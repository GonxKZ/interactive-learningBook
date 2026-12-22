import { describe, expect, it } from 'vitest';
import { leer } from './_pruebas/programas.ts';
import { compilar } from './rust.ts';

/** «E0382@3:a»: el código, la línea contando desde 1 y la variable. */
const errores = (programa: string): readonly string[] =>
  compilar(leer(programa)).map(
    ({ codigo, instruccion, variable }) => `${codigo}@${instruccion + 1}:${variable}`,
  );

describe('usar algo que se ha movido (E0382)', () => {
  it.each([
    ['usarlo después de moverlo', 'a^ b<-a !a', ['E0382@3:a']],
    ['usarlo después de soltarlo', 'a* -a !a', ['E0382@3:a']],
    ['moverlo dos veces', 'a* b<-a c<-a', ['E0382@3:a']],
    ['compartirlo o mirarlo', 'a* -a b=a', ['E0382@3:a']],
    ['prestarlo', 'a^ -a r&a', ['E0382@3:a']],
    ['tocar un campo suyo', 'a* b* -a a.izq=b', ['E0382@4:a']],
    ['soltar un campo suyo', 'a* -a -a.izq', ['E0382@3:a']],
    ['un puntero débil también se mueve al soltarlo', 'a* w~a -w !w', ['E0382@4:w']],
  ])('%s', (_, programa, esperados) => {
    expect(errores(programa)).toEqual(esperados);
  });

  it.each([
    ['darle otro valor lo arregla', 'a* -a a*b !a'],
    ['compartirlo no lo mueve', 'a* b=a !a !b'],
    ['sacar algo de un campo no mueve la variable', 'a* -a.izq !a'],
    ['otra variable con el mismo nombre es otra', '{ a* -a } a*b !a'],
  ])('%s', (_, programa) => {
    expect(errores(programa)).toEqual([]);
  });

  it('de todos los usos señala el último que no llegue menos adentro que el anterior', () => {
    // En una caja, `usar(&a)` lee `*a` y `a.izq` lee `(*a).izq`.
    expect(errores('a^ -a !a !a.izq')).toEqual(['E0382@4:a']);
    expect(errores('a^ -a !a.izq !a')).toEqual(['E0382@3:a']);
    expect(errores('a^ -a !a.izq !a.der')).toEqual(['E0382@4:a']);
  });

  it('a través de un `Rc` todos los usos leen la misma variable, y señala el primero', () => {
    expect(errores('a* -a !a !a.izq')).toEqual(['E0382@3:a']);
  });

  it('cada movimiento tiene su error', () => {
    expect(errores('a* b<-a c<-a !a')).toEqual(['E0382@3:a', 'E0382@4:a']);
  });
});

describe('mover algo prestado (E0505)', () => {
  it.each([
    ['si el préstamo se usa después', 'a^ r&a b<-a !r', ['E0505@3:a']],
    ['soltarlo también es moverlo', 'a^ r&a -a !r', ['E0505@3:a']],
    ['una copia del préstamo lo alarga', 'a^ r&a s&r b<-a !s', ['E0505@4:a']],
    ['usarlo en la misma línea en que se mueve', 'a^ b^ r&b r.izq<-b', ['E0505@4:b']],
    ['moverlo a un campo suyo', 'a^ a.izq<-a', ['E0505@2:a']],
  ])('%s', (_, programa, esperados) => {
    expect(errores(programa)).toEqual(esperados);
  });

  it.each([
    ['si el préstamo ya no se usa', 'a^ r&a !r b<-a'],
    ['si el préstamo se ha llevado a otro sitio', 'a^ b^ r&a r&b c<-a !r'],
    ['si lo que se mueve es otra cosa', 'a^ b^ r&a c<-b !r'],
  ])('no protesta %s', (_, programa) => {
    expect(errores(programa)).toEqual([]);
  });

  it('las copias alargan el préstamo aunque el original apunte ya a otra cosa', () => {
    // El RFC 2094 no distingue en qué línea se copió: por eso `b` cuenta como prestado mientras viva `s`.
    expect(errores('a^ b^ r&a s&r r&b c<-b !s')).toEqual(['E0505@6:b']);
  });
});

describe('cambiar algo prestado (E0506)', () => {
  it('protesta si el préstamo se usa después', () => {
    expect(errores('a* r&a a*b !r')).toEqual(['E0506@3:a']);
    expect(errores('a* b* r&a a=b !r')).toEqual(['E0506@4:a']);
  });

  it('una vez cambiada la variable, el préstamo ya no la estorba', () => {
    expect(errores('a* r&a a*b -a !r')).toEqual(['E0506@3:a']);
  });

  it('no protesta si nadie lo usa después', () => {
    expect(errores('a* r&a !r a*b')).toEqual([]);
  });
});

describe('prestar algo que se acaba antes (E0597)', () => {
  it('señala la línea del préstamo, y no la llave', () => {
    expect(errores('a^ r&a { b^ r&b } !r')).toEqual(['E0597@5:b']);
  });

  it('no protesta si dentro del bloque basta', () => {
    expect(errores('a^ r&a { b^ r&b !r }')).toEqual([]);
    expect(errores('a^ r&a { b^ r&b } r&a !r')).toEqual([]);
  });

  it('al acabar el programa ya nadie usa nada', () => {
    expect(errores('a^ r&a')).toEqual([]);
  });
});

it('devuelve los errores en el orden de las líneas', () => {
  expect(errores('a^ r&a -a !r b* -b !b')).toEqual(['E0505@3:a', 'E0382@7:b']);
});
