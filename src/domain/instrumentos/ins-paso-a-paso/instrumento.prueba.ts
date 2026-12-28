import { describe, expect, it } from 'vitest';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import { aLaVista, mesaDePasoAPaso } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';
import { deHex } from './numeros.ts';

const { motor, escenarios } = mesaDePasoAPaso;

const EJECUTAR = { tipo: 'ejecutar' } as const;
const con = (
  programa: string,
  registros: Configuracion['registros'] = [],
  v: readonly number[] = [],
): Estado => motor.iniciar({ programa, registros, v });
function hastaElFinal(estado: Estado, tope = 200): Estado {
  const accion = motor.siguiente(estado);
  return accion === null || tope === 0
    ? estado
    : hastaElFinal(motor.reducir(estado, accion).estado, tope - 1);
}
const contar = (estado: Estado, accion: Accion = EJECUTAR): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
const valor = (estado: Estado, pieza: string): string | undefined => motor.examinar(estado, pieza)?.valor;

function finales(id: string): readonly Estado[] {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  return [escena.configuracion, escena.comparar?.configuracion]
    .filter((una) => una !== undefined)
    .map((una) => hastaElFinal(motor.iniciar(una)));
}
function respuesta(id: string): string {
  const prediccion = escenarios.find((una) => una.id === id)?.prediccion;
  const [uno, otro = uno] = finales(id).map((estado) => ({ estado, terminada: true }));
  if (prediccion === undefined || uno === undefined || otro === undefined)
    throw new Error(`«${id}» no pregunta`);
  if (prediccion.segun === 'esta-historia') {
    return `${String(prediccion.opciones[prediccion.correcta([uno])])}. ${prediccion.explicacion([uno])}`;
  }
  if (prediccion.segun !== 'las-dos-historias') throw new Error(`«${id}» pregunta por todas`);
  return `${String(prediccion.opciones[prediccion.correcta([uno, otro])])}. ${prediccion.explicacion([uno, otro])}`;
}

describe('las escenas', () => {
  it('escribir 32 bits borra los de arriba, y escribir 8 no', () => {
    expect(respuesta('mover-y-sumar')).toMatch(
      /^Solo en `rsi`\. `rsi` acaba con 0x7 y `rdi` con 0xffffffffffffff07\./u,
    );
    const [final] = finales('mover-y-sumar');
    expect(final === undefined ? [] : ['rax', 'rdx'].map((cual) => valor(final, cual))).toEqual(['8', '40']);
  });
  it('el bucle suma los cuatro y deja el puntero detrás del último', () => {
    expect(respuesta('un-bucle')).toMatch(
      /^Con la del sitio que hay después del último\. Acaba en 0x404020, 32 bytes/u,
    );
    const [final] = finales('un-bucle');
    expect(final === undefined ? '' : valor(final, 'rax')).toBe('100');
  });
  it('jg no salta con −1 y 1, y ja sí', () => {
    expect(respuesta('jg-o-ja')).toMatch(
      /^Solo en el de `ja`\. Con `jg` el resultado es 0, y con `ja`, 1\./u,
    );
  });
  it('la tabla lleva al producto, y un número negativo, a ninguno', () => {
    expect(respuesta('saltar-por-una-tabla')).toMatch(/^60 y 0\. Con el 2 devuelve 60, y con el −3, 0\./u);
  });
  it('la libre dice si rdi es mayor de las dos maneras', () => {
    const [final] = finales('libre');
    expect(final === undefined ? [] : [valor(final, 'rax'), valor(final, 'rcx')]).toEqual(['1', '1']);
  });
});

describe('lo que cuenta cada paso', () => {
  it('dice qué hace la instrucción y qué ha cambiado', () => {
    expect(contar(con('movq $5, %rax\nret'))).toBe('`movq $5, %rax`. Pone 5 en rax. `rax` pasa de 0 a 5.');
  });
  it('si solo se escribe una parte del registro, el resto se ve en hexadecimal', () => {
    const lleno = (texto: string, rdi: string) => contar(con(texto, [{ registro: 'rdi', valor: rdi }]));
    expect(lleno('movb $7, %dil', '-1')).toMatch(/`rdi` pasa de 0xffffffffffffffff a 0xffffffffffffff07\.$/u);
    expect(lleno('movw $7, %di', '0x12345')).toMatch(/`rdi` pasa de 0x12345 a 0x10007\.$/u);
    // Si por encima no hay nada, y si se escribe el registro entero, el número es el que se lee.
    expect(lleno('movb $7, %dil', '255')).toMatch(/`rdi` pasa de 255 a 7\.$/u);
    expect(lleno('movl $7, %edi', '-1')).toMatch(/`rdi` pasa de −1 a 7\.$/u);
    expect(lleno('decq %rdi', '-1')).toMatch(/`rdi` pasa de −1 a −2\. /u);
  });
  it('dice que la función ha terminado cuando vuelve a quien la llamó', () => {
    const vuelta = con('ret');
    expect(contar(vuelta)).toMatch(/Vuelve a 0x400100\..*La función ha terminado\.$/u);
    const acabada = motor.reducir(vuelta, EJECUTAR).estado;
    expect(motor.siguiente(acabada)).toBeNull();
    expect(contar(acabada)).toBe('La función ya ha vuelto a quien la llamó.');
  });
  it('dice por qué muere un programa y no sigue', () => {
    const suelto = con('movq 60, %rax');
    expect(contar(suelto)).toMatch(/Ha intentado leer en 0x3c, donde no hay nada\..*`SIGSEGV`\.$/u);
    const muerto = motor.reducir(suelto, EJECUTAR).estado;
    expect(contar(muerto)).toBe('El programa se ha acabado y ya no ejecuta nada.');
    expect(valor(muerto, 'contador')).toBe('0x401000, parado');
  });
  it('explica en qué línea está el error de un programa que no se puede ensamblar', () => {
    const roto = con('nop\nmovq %rax');
    expect(motor.siguiente(roto)).toBeNull();
    expect(contar(roto)).toMatch(/^El programa no se puede ensamblar\. Línea 2: /u);
  });
  it('anuncia lo que va a ejecutar', () => {
    expect(motor.describir(EJECUTAR, con('  nop'))).toBe('Ejecuta `nop`');
    const perdido = hastaElFinal(con('nop'), 1);
    expect(motor.describir(EJECUTAR, perdido)).toBe('Busca la instrucción siguiente');
  });
});

describe('poner un número en un registro', () => {
  const partida = con('addq %rdi, %rax\nret', [], [1]);
  const poner = (registro: string, escrito: string): Accion => ({ tipo: 'poner', registro, valor: escrito });
  it('admite negativos, hexadecimales y la dirección del array', () => {
    expect(contar(partida, poner('rdi', '-1'))).toBe('Has puesto −1 en `rdi`.');
    expect(deHex(motor.reducir(partida, poner('rdi', '-1')).estado.maquina.registros[7] ?? '0')).toBe(
      2n ** 64n - 1n,
    );
    expect(contar(partida, poner('rax', '0x10'))).toBe('Has puesto 16 en `rax`.');
    expect(contar(partida, poner('rdi', 'v'))).toBe('Has puesto 0x404000 en `rdi`.');
    expect(motor.describir(poner('rdi', 'v'), partida)).toBe('Pone v en `rdi`');
  });
  it('admite el signo menos del libro, que no es el guion del teclado', () => {
    expect(contar(partida, poner('rdi', '−1'))).toBe('Has puesto −1 en `rdi`.');
    expect(valor(con('incq %rdi', [{ registro: 'rdi', valor: '−7' }]), 'rdi')).toBe('−7');
  });
  it('no recorta un número que no cabe en 64 bits', () => {
    const maximo = String(2n ** 64n - 1n);
    const minimo = String(-(2n ** 63n));
    expect(contar(partida, poner('rdi', maximo))).toBe('Has puesto −1 en `rdi`.');
    expect(contar(partida, poner('rdi', minimo))).toBe('Has puesto 0x8000000000000000 en `rdi`.');
    for (const escrito of [String(2n ** 64n), String(-(2n ** 63n) - 1n)]) {
      expect(contar(partida, poner('rdi', escrito))).toBe(`El número ${escrito} no cabe en 64 bits.`);
      expect(motor.reducir(partida, poner('rdi', escrito)).estado).toBe(partida);
    }
  });
  it('explica lo que no puede hacer y deja todo como estaba', () => {
    expect(contar(partida, poner('r9', '1'))).toBe('El registro «r9» no lo usa este programa.');
    expect(contar(partida, poner('nada', '1'))).toBe('El registro «nada» no lo usa este programa.');
    expect(contar(partida, poner('rdi', 'siete'))).toBe('El valor «siete» no es un número.');
    expect(motor.reducir(partida, poner('rdi', 'siete')).estado).toBe(partida);
    expect(contar(hastaElFinal(partida), poner('rdi', '1'))).toBe(
      'La función ya ha vuelto a quien la llamó.',
    );
  });
});

describe('las piezas', () => {
  const partida = con('otra: addq (%rdi), %rax\njne otra\nret', [{ registro: 'rdi', valor: 'v' }], [10, -20]);
  const pieza = (id: string) => motor.examinar(partida, id);
  it('solo enseña los registros que usa el programa', () => {
    expect(pieza('registros')).toMatchObject({ valor: '2 de 16', partes: ['rax', 'rdi'] });
    expect(pieza('rbx')).toBeNull();
  });
  it('un registro se ve entero y por sus partes', () => {
    const grande = con('ret', [{ registro: 'rcx', valor: '-2' }]);
    expect(motor.examinar(grande, 'rcx')).toMatchObject({
      nombre: '`rcx`',
      valor: '−2',
      cifras: [
        { nombre: 'rcx', valor: '0xfffffffffffffffe' },
        { nombre: 'ecx', valor: '0xfffffffe' },
        { nombre: 'cx', valor: '0xfffe' },
        { nombre: 'cl', valor: '0xfe' },
      ],
    });
  });
  it('el array dice quién apunta a cada elemento', () => {
    expect(motor.piezas(partida)).toEqual(['contador', 'registros', 'banderas', 'programa', 'v']);
    expect(motor.piezas(con('ret'))).toEqual(['contador', 'registros', 'banderas', 'programa']);
    expect(pieza('v')).toMatchObject({ valor: '2 números de 8 bytes', partes: ['v-0', 'v-1'] });
    expect(pieza('v-0')).toMatchObject({
      nombre: '`v[0]`',
      valor: '10',
      explicacion: 'Ocupa los 8 bytes que empiezan en 0x404000, la dirección que hay ahora en rdi.',
    });
    expect(pieza('v-1')).toMatchObject({
      valor: '−20',
      explicacion: 'Ocupa los 8 bytes que empiezan en 0x404008.',
    });
    expect([pieza('v-2'), pieza('v-x')]).toEqual([null, null]);
  });
  it('cada línea lleva su dirección, sus bytes y lo que hace', () => {
    expect(pieza('linea-2')).toMatchObject({
      nombre: 'Línea 2',
      valor: '`jne otra`',
      cifras: [
        { nombre: 'Dirección', valor: '0x401003' },
        { nombre: 'Bytes', valor: '75 fb' },
      ],
    });
    expect(motor.examinar(con('ret\n.byte 7'), 'linea-2')?.explicacion).toBe(
      'Son datos que acompañan al programa.',
    );
  });
  it('el contador señala la línea que toca', () => {
    expect(pieza('contador')).toMatchObject({
      valor: '0x401000',
      explicacion: 'Guarda la dirección de la instrucción que toca, `addq (%rdi), %rax`.',
      relaciones: [{ tipo: 'apunta', hacia: 'linea-1' }],
    });
    const perdido = hastaElFinal(con('nop'), 1);
    expect(motor.examinar(perdido, 'contador')?.explicacion).toBe(
      'En la dirección que guarda no hay ninguna instrucción de este programa.',
    );
  });
  it('las banderas dicen su valor', () => {
    const cero = hastaElFinal(con('xorl %eax, %eax\nret'), 1);
    expect(['zf', 'sf', 'cf', 'of'].map((cual) => valor(cero, cual))).toEqual(['1', '0', '0', '0']);
    expect(motor.examinar(cero, 'zf')?.nombre).toBe('ZF, cero');
  });
  it('CF se explica también para una resta, que se sale por abajo', () => {
    expect(motor.examinar(con('nop'), 'cf')?.explicacion).toBe(
      'Vale 1 si la última cuenta se ha salido, leída sin signo: una suma que no cabe o una resta que daría menos que cero.',
    );
  });
  it('dice qué registros tiene que devolver una función como los encontró', () => {
    const todos = 'rax rcx rdx rbx rsp rbp rsi rdi r8 r9 r10 r11 r12 r13 r14 r15'.split(' ');
    const conTodos = con(
      'nop',
      todos.map((registro) => ({ registro, valor: '0' })),
    );
    const devueltos = todos.filter((registro) =>
      motor.examinar(conTodos, registro)?.explicacion.endsWith('tiene que devolverlo como lo encontró.'),
    );
    expect(devueltos).toEqual(['rbx', 'rbp', 'r12', 'r13', 'r14', 'r15']);
    expect(motor.examinar(conTodos, 'r10')?.explicacion).toBe('Un registro corriente.');
  });
  it('un paso nombra lo que ha cambiado y nada más', () => {
    const [suceso] = motor.reducir(con('movq $5, %rax\nret'), EJECUTAR).sucesos;
    expect(suceso === undefined ? [] : motor.narrar(suceso).piezas).toEqual(['contador', 'rax']);
  });
});

describe('lo que se ve del programa', () => {
  const seVe = (estado: Estado): readonly string[] =>
    aLaVista(estado).map((renglon) =>
      renglon.tipo === 'etiqueta' ? `${renglon.nombre}:` : String(renglon.linea.numero),
    );
  const numeros = (desde: number, hasta: number): readonly string[] =>
    Array.from({ length: hasta - desde + 1 }, (_, cual) => String(desde + cual));
  const NOPS = 'nop\n'.repeat(20);

  it('si cabe, entero', () => {
    const corto = con('a: nop\nret');
    expect(seVe(corto)).toEqual(['a:', '1', '2']);
    expect(motor.examinar(corto, 'programa')).toMatchObject({
      explicacion: 'Las instrucciones, en la memoria, una detrás de otra.',
      partes: ['linea-1', 'linea-2'],
    });
  });
  it('si no cabe, por páginas, y la última acaba con el programa', () => {
    const DIECIOCHO = 'nop\n'.repeat(18);
    expect(seVe(con(DIECIOCHO))).toEqual(numeros(1, 5));
    expect(seVe(hastaElFinal(con(DIECIOCHO), 4))).toEqual(numeros(1, 5));
    expect(seVe(hastaElFinal(con(DIECIOCHO), 5))).toEqual(numeros(6, 10));
    expect(seVe(hastaElFinal(con(DIECIOCHO), 15))).toEqual(numeros(14, 18));
    expect(motor.examinar(con(NOPS), 'programa')).toMatchObject({
      valor: '20 líneas',
      partes: numeros(1, 5).map((numero) => `linea-${numero}`),
    });
    expect(motor.examinar(con(NOPS), 'programa')?.explicacion).toMatch(
      / Se ven las 5 que rodean a la que toca\.$/u,
    );
  });
  it('los registros y el array le quitan sitio', () => {
    const losPrimeros = (cuantos: number) =>
      Array.from({ length: cuantos }, (_, cual) => ({ registro: registro64(cual), valor: '0' }));
    expect([6, 7, 8, 9, 16].map((cuantos) => seVe(con(NOPS, losPrimeros(cuantos))).length)).toEqual([
      5, 4, 4, 3, 3,
    ]);
    expect([4, 5, 7].map((cuantos) => seVe(con(NOPS, losPrimeros(cuantos), [1])).length)).toEqual([5, 4, 3]);
  });
  it('se pasa de página en una etiqueta, y un bucle no la cambia', () => {
    const escena = escenarios.find(({ id }) => id === 'un-bucle');
    const partida = escena === undefined ? con('') : motor.iniciar(escena.configuracion);
    expect(seVe(partida)).toEqual(['suma:', ...numeros(2, 5)]);
    const enElBucle = Array.from({ length: 16 }, (_, pasos) => seVe(hastaElFinal(partida, 4 + pasos)));
    expect(new Set(enElBucle.map((una) => una.join(' ')))).toEqual(new Set(['otra: 7 8 9 10']));
    // Cuando ha vuelto, sigue en la página de su `ret`.
    expect(seVe(hastaElFinal(partida))).toEqual(['10', '11', 'vacio:', '13', '14']);
  });
});

describe('los invariantes', () => {
  const [codigo] = motor.invariantes;
  const partida = con('nop\nret');
  it('notan que alguien ha tocado el programa', () => {
    const { maquina } = partida;
    const tocada = maquina.zonas.map((zona) =>
      zona.id === 'programa' ? { ...zona, bytes: [0x90, 0x90] } : zona,
    );
    expect(codigo?.seCumple(partida)).toBe(true);
    expect(codigo?.seCumple({ ...partida, maquina: { ...maquina, zonas: tocada } })).toBe(false);
  });
  it('se cumplen también en un programa que se sale por el final o que salta a cualquier sitio', () => {
    for (const texto of ['nop', 'jmp *%rdi']) {
      for (let pasos = 0; pasos < 3; pasos += 1) {
        const estado = hastaElFinal(con(texto), pasos);
        expect(motor.invariantes.every(({ seCumple }) => seCumple(estado))).toBe(true);
      }
    }
  });
});
