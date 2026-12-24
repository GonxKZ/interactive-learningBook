import { describe, expect, it } from 'vitest';
import { mesaDeLaPila } from './instrumento.ts';
import type { Estado } from './instrumento.ts';

const { motor } = mesaDeLaPila;
/** Ejecuta entero un programa que solo tiene las instrucciones que se le dan. */
function tras(...instrucciones: readonly string[]): Estado {
  return instrucciones.reduce<Estado>(
    (estado) => motor.reducir(estado, { tipo: 'ejecutar' }).estado,
    motor.iniciar({ programa: instrucciones.join('\n'), entrada: '', sinRed: true }),
  );
}
/** Lo que hay apuntado de cada palabra, de la cima hacia arriba. Una exclamación, si la han pisado. */
const apuntado = ({ notas }: Estado): readonly string[] =>
  notas.map(({ contenido, pisado }) => {
    const que = contenido.tipo === 'registro' ? contenido.registro : contenido.tipo;
    return pisado ? `${que}!` : que;
  });

describe('qué se guarda en cada palabra', () => {
  it('lo que apila push depende de lo que lleve detrás', () => {
    expect(apuntado(tras('pushq %rdi', 'pushq $5', 'pushq %rbx'))).toEqual(['rbx', 'datos', 'rdi']);
  });
  it('el canario se reconoce por su valor', () => {
    const programa = ['subq $16, %rsp', 'movq %fs:40, %rax', 'movq %rax, 8(%rsp)', 'movq $7, (%rsp)'];
    expect(apuntado(tras(...programa))).toEqual(['datos', 'canario']);
  });
  it('lo que se recoge deja de estar apuntado', () => {
    expect(apuntado(tras('pushq %rdi', 'pushq %rsi', 'popq %rax'))).toEqual(['rdi']);
  });
  it('lo que se escribe fuera de la pila no cuenta', () => {
    expect(apuntado(tras('pushq %rdi', 'movq $1, %fs:0'))).toEqual(['rdi']);
  });
  it('una llamada abre un marco, que sigue abierto mientras no se recoja su vuelta', () => {
    const dentro = tras('call f', 'f: nop', 'nop');
    expect(dentro.marcos).toMatchObject([
      { numero: 0, techo: null },
      { numero: 1, funcion: 'f', techo: 0x7fff_ffff_dfe8, vuelta: '0000000000401005' },
    ]);
    expect(apuntado(dentro)).toEqual(['vuelta']);
  });
});

describe('qué está pisado', () => {
  // Los registros empiezan a cero: las dos palabras guardan ceros.
  const DOS = ['pushq %rdi', 'pushq %rsi'];
  it.each([
    ['movb $1, (%rsp)', ['rsi!', 'rdi']],
    ['movb $1, 7(%rsp)', ['rsi!', 'rdi']],
    ['movb $1, 8(%rsp)', ['rsi', 'rdi!']],
    // Escribir lo mismo que había no estropea nada.
    ['movb $0, (%rsp)', ['rsi', 'rdi']],
    // Cuatro bytes repartidos entre las dos palabras.
    ['movl $-1, 6(%rsp)', ['rsi!', 'rdi!']],
    ['movl $1, 6(%rsp)', ['rsi!', 'rdi']],
    ['movl $0x10000, 6(%rsp)', ['rsi', 'rdi!']],
    // Ocho bytes en su sitio son una cosa nueva. Fuera de su sitio, no.
    ['movq $1, (%rsp)', ['datos', 'rdi']],
    ['movq $-1, 4(%rsp)', ['rsi!', 'rdi!']],
  ])('después de `%s`', (instruccion, esperado) => {
    expect(apuntado(tras(...DOS, instruccion))).toEqual(esperado);
  });
  it('lo pisado sigue pisado aunque se le vuelva a escribir lo mismo', () => {
    expect(apuntado(tras(...DOS, 'movb $1, (%rsp)', 'movb $1, (%rsp)'))).toEqual(['rsi!', 'rdi']);
  });
  it('unos datos no se pisan: son para escribir en ellos', () => {
    expect(apuntado(tras('subq $8, %rsp', 'movb $1, (%rsp)'))).toEqual(['datos']);
    expect(apuntado(tras('subq $8, %rsp', 'movb $1, (%rsp)', 'movb $2, (%rsp)'))).toEqual(['datos']);
  });
});
