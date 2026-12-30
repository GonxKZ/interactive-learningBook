import { describe, expect, it } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { revisarMotor, escribirPiezas } from '../_pruebas/revisar-motor.ts';
import { COMPLETO } from '../_pruebas/completo.ts';
import { bajar } from './bajar.ts';
import { glosarX86 } from './glosas-x86.ts';
import { motorDeX86 } from './motor-de-x86.ts';
import { enSsa, optimizar } from './pases.ts';
import { escribirFuncionX86, escribirModuloX86, generarX86 } from './x86.ts';

const traducir = (fuente: string, pases: Parameters<typeof optimizar>[1] = []): string => {
  const comprobado = comprobar(fuente);
  const modulo = generarX86(comprobado, optimizar(enSsa(bajar(comprobado)), pases));
  return pases.length === 0 ? escribirModuloX86(modulo) : modulo.funciones.map(escribirFuncionX86).join('\n');
};

describe('la traducción a x86-64', () => {
  it('es siempre la que se ha revisado', async () => {
    await expect(`${traducir(COMPLETO)}\n`).toMatchFileSnapshot('../_pruebas/completo.s');
  });

  it('compara y salta con una sola pareja de instrucciones', () => {
    const codigo = traducir('fn menor(a: Ent, b: Ent) -> Ent { si a < b { devuelve a; } devuelve b; }', [
      'copias',
    ]);
    expect(codigo).toContain('cmp');
    expect(codigo).not.toContain('set');
  });

  it('lee un campo dentro de la suma que lo usa', () => {
    const codigo = traducir('estructura P { x: Num, y: Num }\nfn suma(p: P) -> Num { devuelve p.x + p.y; }', [
      'copias',
    ]);
    expect(codigo).toMatch(/addsd xmm\d+, \[\w+ \+ 8\]/u);
  });

  it('pasa un `Num` en un registro de coma flotante aunque esté derramado', () => {
    // Salió de comparar mil programas al azar: `dt` llegaba a `f` en `rsi`, donde se esperaba el entero.
    const codigo = traducir(`fn f(a: Num, n: Ent) { escribe(texto(n)); escribe(texto(a)); }
regla r(p: Particula, dt: Num) -> Particula { f(dt, 7); devuelve p con { vy: dt }; }`);
    expect(codigo).toMatch(/movsd xmm0, \[rbp - \d+\]\n\s+mov rsi, 7\n/u);
    expect(codigo).not.toMatch(/mov rsi, \[rbp/u);
  });
});

describe('las glosas de x86-64', () => {
  it('dicen lo que hace cada instrucción', () => {
    expect(
      ['mov rax, rbx', 'mov [rbp - 8], rdi', 'mov rax, [rbx + 8]', 'jo .L1_p1_1_2', 'cmovs rax, rcx'].map(
        (texto) => glosarX86(['neg rax', texto, 'comisd xmm0, xmm1', 'setnp cl'])[1],
      ),
    ).toMatchInlineSnapshot(`
      [
        "Copia \`rbx\` en \`rax\`.",
        "Guarda \`rdi\` en memoria.",
        "Trae el dato de memoria a \`rax\`.",
        "Salta a \`.L1_p1_1_2\` si la cuenta anterior no ha cabido en 64 bits.",
        "Copia \`rcx\` en \`rax\` solo si el resultado ha sido negativo. No hay ningún salto.",
      ]
    `);
    expect(glosarX86(['mov edi, 1', 'mov edi, 1', 'mov esi, 2', 'mov edx, 16', 'call l_error'])).toEqual([
      'Copia `1` en `edi`.',
      'El número de la clase de fallo.',
      'La línea del programa donde ha pasado.',
      'La columna donde ha pasado.',
      'Avisa del fallo. De aquí no se vuelve.',
    ]);
    expect(() => glosarX86(['hlt'])).toThrow('No hay glosa para `hlt`');
    expect(() => glosarX86(['jb .L1'])).toThrow('No hay glosa para `jb .L1` con los indicadores de nada.');
    expect(() => glosarX86(['neg rax', 'jb .L1'])).toThrow('con los indicadores de cuenta.');
  });

  it('tienen una frase para cada condición, según lo que haya cambiado los indicadores', () => {
    const LETRAS = {
      'cmp rax, rcx': ['e', 'ne', 'l', 'le', 'g', 'ge', 'b'],
      'comisd xmm0, xmm1': ['e', 'ne', 'b', 'be', 'a', 'ae', 'p', 'np'],
      'test eax, eax': ['e', 'ne'],
      'add rax, rcx': ['o', 's'],
    };
    const frases = Object.entries(LETRAS).flatMap(([antes, letras]) =>
      letras.map((letra) => {
        const [, frase = ''] = glosarX86([antes, `j${letra} .L1`]);
        return `${antes.split(' ')[0] ?? ''} ${letra}: ${frase.replace('Salta a `.L1` si ', '')}`;
      }),
    );
    expect(frases.join('\n')).toMatchInlineSnapshot(`
      "cmp e: eran iguales.
      cmp ne: no eran iguales.
      cmp l: el primero era menor.
      cmp le: el primero era menor o igual.
      cmp g: el primero era mayor.
      cmp ge: el primero era mayor o igual.
      cmp b: el primero era menor, contándolos como números sin signo.
      comisd e: eran iguales o alguno es \`nan\`.
      comisd ne: eran distintos y ninguno es \`nan\`.
      comisd b: el primero era menor o alguno es \`nan\`.
      comisd be: el primero era menor o igual, o alguno es \`nan\`.
      comisd a: el primero era mayor.
      comisd ae: el primero era mayor o igual.
      comisd p: alguno de los dos es \`nan\`.
      comisd np: ninguno de los dos es \`nan\`.
      test e: era cero.
      test ne: no era cero.
      add o: la cuenta anterior no ha cabido en 64 bits.
      add s: el resultado ha sido negativo."
    `);
  });

  it('dicen de una misma letra lo que quiere decir detrás de cada comparación', () => {
    const detrasDe = (compara: string, ...siguen: readonly string[]): readonly string[] =>
      glosarX86([compara, 'mov rax, rbx', ...siguen]).slice(2);
    expect(detrasDe('comisd xmm0, xmm1', 'ja .L1', 'jbe .L2', 'setae al')).toEqual([
      'Salta a `.L1` si el primero era mayor.',
      'Salta a `.L2` si el primero era menor o igual, o alguno es `nan`.',
      'Pone `al` a 1 si el primero era mayor o igual, y a 0 si no.',
    ]);
    expect(detrasDe('ucomisd xmm0, xmm1', 'jne .L1', 'jp .L1', 'setnp cl')).toEqual([
      'Salta a `.L1` si eran distintos y ninguno es `nan`.',
      'Salta a `.L1` si alguno de los dos es `nan`.',
      'Pone `cl` a 1 si ninguno de los dos es `nan`, y a 0 si no.',
    ]);
    expect(detrasDe('cmp rax, rcx', 'jb .L1', 'cmovg rax, rcx', 'je .L2')).toEqual([
      'Salta a `.L1` si el primero era menor, contándolos como números sin signo.',
      'Copia `rcx` en `rax` solo si el primero era mayor. No hay ningún salto.',
      'Salta a `.L2` si eran iguales.',
    ]);
    expect(detrasDe('test eax, eax', 'je .L1', 'jne .L2')).toEqual([
      'Salta a `.L1` si era cero.',
      'Salta a `.L2` si no era cero.',
    ]);
  });
});

describe('el motor del generador', () => {
  it('cuenta qué cabe en qué y escribe la función entera', async () => {
    const fuente = `fn suma(tope: Ent) -> Ent {
  var total = 0;
  para i en 0..tope { si i % 3 == 0 { total = total + i; } }
  devuelve total;
}`;
    const { relato, defectos, estados } = revisarMotor(motorDeX86, { fuente, pases: ['copias'] });
    expect(defectos).toEqual([]);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) throw new Error('No hay ningún estado');
    await expect(`${relato.join('\n')}\n\n${escribirPiezas(motorDeX86, ultimo)}\n`).toMatchFileSnapshot(
      '../_pruebas/historias/x86.txt',
    );
  });

  it('dice quién mira la comparación: el `no`, o el salto en el que caben los dos', () => {
    const quienMira = (cuerpo: string): readonly string[] =>
      revisarMotor(motorDeX86, {
        fuente: `fn f(a: Ent, b: Ent) -> Bool { ${cuerpo} }`,
        pases: ['copias'],
      }).relato.flatMap((linea) => /El (?:salto|`no`) mirará/u.exec(linea)?.[0] ?? []);
    expect(quienMira('devuelve no (a == b);')).toEqual(['El `no` mirará']);
    expect(quienMira('si no (a == b) { devuelve cierto; } devuelve falso;')).toEqual(['El salto mirará']);
  });

  it('con errores no escribe nada', () => {
    const { estados, defectos } = revisarMotor(motorDeX86, { fuente: 'sea a = b;' });
    expect(defectos).toEqual([]);
    expect(estados).toHaveLength(1);
  });
});
