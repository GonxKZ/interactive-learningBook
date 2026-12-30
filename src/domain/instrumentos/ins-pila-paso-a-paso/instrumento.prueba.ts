import { describe, expect, it } from 'vitest';
import { aLaVista, mesaDeLaPila } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';
import { SALUDA, SALUDA_CON_CANARIO } from './programas.ts';

const { motor, escenarios } = mesaDeLaPila;
const EJECUTAR = { tipo: 'ejecutar' } as const;

const con = (programa: string, entrada = ''): Estado => motor.iniciar({ programa, entrada, sinRed: true });
function avanzar(estado: Estado, pasos = 200): Estado {
  const accion = motor.siguiente(estado);
  return accion === null || pasos === 0 ? estado : avanzar(motor.reducir(estado, accion).estado, pasos - 1);
}
const contar = (estado: Estado): string =>
  motor
    .reducir(estado, EJECUTAR)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
const pieza = (estado: Estado, id: string) => motor.examinar(estado, id);
const final = (estado: Estado) => estado.maquina.final;

function escena(id: string) {
  const esta = escenarios.find((una) => una.id === id);
  if (esta === undefined) throw new Error(`No hay escena «${id}»`);
  return esta;
}
const alPaso = (id: string, pasos: number): Estado => avanzar(motor.iniciar(escena(id).configuracion), pasos);
function respuesta(id: string): string {
  const { prediccion, configuracion, comparar } = escena(id);
  const acabar = (una: Configuracion) => ({ estado: avanzar(motor.iniciar(una)), terminada: true });
  const uno = acabar(configuracion);
  if (prediccion?.segun === 'esta-historia') {
    return `${String(prediccion.opciones[prediccion.correcta([uno])])}. ${prediccion.explicacion([uno])}`;
  }
  if (prediccion?.segun !== 'las-dos-historias' || comparar === undefined) throw new Error('No pregunta');
  const pareja = [uno, acabar(comparar.configuracion)] as const;
  return `${String(prediccion.opciones[prediccion.correcta(pareja)])}. ${prediccion.explicacion(pareja)}`;
}
/** El contenido de la pila en uso, de la dirección más alta a la más baja. */
const enUso = (estado: Estado): readonly string[] =>
  estado.marcos.flatMap(({ numero }) =>
    (pieza(estado, `marco-${numero}`)?.partes ?? []).map((id) => {
      const { nombre, valor } = pieza(estado, id) ?? { nombre: '', valor: '' };
      return `${nombre.replace(/^\S+ /u, '')}: ${valor}`;
    }),
  );

describe('las escenas', () => {
  it('lo último en apilarse es lo primero que se recoge', () => {
    expect(respuesta('apilar-y-recoger')).toMatch(/^−7\. Devuelve −7\./u);
  });
  it('la dirección de vuelta sigue en la memoria después de volver', () => {
    expect(respuesta('entrar-y-volver')).toMatch(/^La misma dirección\. Sigue ahí 0x4010/u);
    expect(final(alPaso('entrar-y-volver', 200))).toEqual({ tipo: 'termina', codigo: 25 });
  });
  it('factorial(4) ocupa 56 bytes', () => {
    expect(respuesta('factorial')).toMatch(/^56 bytes\. Llega a ocupar 56 bytes\./u);
    expect(final(alPaso('factorial', 200))).toEqual({ tipo: 'termina', codigo: 24 });
  });
  it('sin canario muere al volver, y con él se para antes', () => {
    expect(respuesta('un-nombre-largo')).toMatch(
      /^El primero muere y el segundo se para solo\. Sin canario: .*`SIGSEGV`\. Con él: El programa termina con el código 134\./u,
    );
    expect(respuesta('un-nombre-largo')).not.toMatch(/0x[\da-f]{9}/u);
  });
});

describe('los marcos', () => {
  it('aparecen al entrar en una función y se sueltan al volver', () => {
    const funciones = (pasos: number): readonly string[] =>
      alPaso('entrar-y-volver', pasos).marcos.map(({ funcion }) => funcion);
    expect(funciones(0)).toEqual(['_start']);
    expect(funciones(1)).toEqual(['_start', 'main']);
    expect(funciones(5)).toEqual(['_start', 'main', 'dos_cuadrados']);
    expect(funciones(10)).toEqual(['_start', 'main', 'dos_cuadrados', 'cuadrado']);
    expect(funciones(13)).toEqual(['_start', 'main', 'dos_cuadrados']);
    expect(funciones(200)).toEqual(['_start']);
  });
  it('dos llamadas a la misma función son dos marcos', () => {
    const { marcos } = alPaso('entrar-y-volver', 16);
    expect(marcos.at(-1)).toMatchObject({ numero: 4, funcion: 'cuadrado' });
    expect(pieza(alPaso('entrar-y-volver', 16), 'marco-4')).toMatchObject({
      nombre: 'Marco de cuadrado, llamada 4',
      valor: '8 bytes',
      padre: 'pila',
    });
  });
  it('cada sitio dice qué se guardó en él', () => {
    expect(enUso(alPaso('entrar-y-volver', 10))).toEqual([
      'vuelta de main: 0x401005',
      'sin usar: 0',
      expect.stringMatching(/^vuelta de dos_cuadrados: 0x4010/u),
      'rbp guardado: 0',
      'rbx guardado: 0',
      'sin usar: 0',
      expect.stringMatching(/^vuelta de cuadrado: 0x4010/u),
    ]);
  });
  it('la pila lleva la cuenta de lo que ocupa', () => {
    expect(pieza(alPaso('entrar-y-volver', 10), 'pila')).toMatchObject({
      valor: '56 bytes en uso',
      cifras: [{ valor: '56 bytes' }],
      partes: ['marco-1', 'marco-2', 'marco-3'],
    });
    expect(pieza(alPaso('entrar-y-volver', 200), 'pila')).toMatchObject({
      valor: '0 bytes en uso',
      cifras: [{ valor: '56 bytes' }],
    });
    expect(pieza(alPaso('entrar-y-volver', 0), 'libre')?.valor).toBe('96 bytes');
  });
});

describe('lo que se ve del programa', () => {
  const texto = (estado: Estado): readonly string[] => aLaVista(estado).lineas.map((linea) => linea.texto);
  it('es la función en marcha, y cambia al entrar en otra', () => {
    expect(aLaVista(alPaso('entrar-y-volver', 0)).nombre).toBe('_start');
    expect(aLaVista(alPaso('entrar-y-volver', 1)).nombre).toBe('main');
    expect(texto(alPaso('entrar-y-volver', 1))).toEqual([
      'subq $8, %rsp',
      'movl $3, %edi',
      'movl $4, %esi',
      'call dos_cuadrados',
      'addq $8, %rsp',
    ]);
    expect(pieza(alPaso('entrar-y-volver', 1), 'programa')).toMatchObject({
      valor: '`main`',
      partes: [7, 8, 9, 10, 11].map((linea) => `linea-${linea}`),
    });
  });
  it('una función larga se ve de cinco en cinco', () => {
    const [antes, despues] = [avanzar(con(SALUDA_CON_CANARIO), 8), avanzar(con(SALUDA_CON_CANARIO), 11)];
    expect([antes, despues].map((estado) => aLaVista(estado).nombre)).toEqual(['saluda', 'saluda']);
    expect(texto(antes)).toHaveLength(5);
    expect(texto(antes).at(-1)).toBe('movq %rax, -8(%rbp)');
    expect(texto(despues)).toEqual([
      'xorl %eax, %eax',
      'leaq -32(%rbp), %rdi',
      'call lee',
      'movq -8(%rbp), %rax',
      'subq %fs:40, %rax',
    ]);
  });
  it('una etiqueta a la que se salta no empieza otra función', () => {
    expect(con(SALUDA_CON_CANARIO).funciones.map(({ nombre }) => nombre)).toEqual([
      '_start',
      'main',
      'saluda',
      'lee',
      'aborta',
      'nadie_la_llama',
    ]);
  });
  it('si el programa se ha perdido, es la función en la que debería estar', () => {
    // Tres letras de más dejan 0x414141, una dirección posible en la que no hay nada: `ret` salta y se pierde.
    const perdido = avanzar(con(SALUDA, 'A'.repeat(27)));
    expect(perdido.maquina).toMatchObject({ pc: '0000000000414141', final: { tipo: 'muere' } });
    expect(aLaVista(perdido).nombre).toBe('main');
    expect(pieza(perdido, 'contador')?.relaciones).toEqual([]);
    // Con todos los bytes cambiados la dirección no puede existir, y es `ret` quien falla, todavía en `saluda`.
    expect(aLaVista(avanzar(con(SALUDA, 'A'.repeat(48)))).nombre).toBe('saluda');
  });
  it('no enseña los registros que no hacen falta para seguir una llamada', () => {
    expect(pieza(con(SALUDA_CON_CANARIO), 'registros')?.partes).toEqual(['rax', 'rsp', 'rbp', 'rsi', 'rdi']);
  });
});

describe('lo que se ve de la pila', () => {
  const seVen = (estado: Estado): readonly string[] =>
    (pieza(estado, 'pila')?.partes ?? []).map((id) => {
      const partes = pieza(estado, id)?.partes ?? [];
      return `${id}: ${partes.map((parte) => parte.replace('palabra-', '')).join(' ')}`;
    });
  it('son siete palabras, desde la primera mientras caben', () => {
    expect(seVen(alPaso('entrar-y-volver', 0))).toEqual(['marco-0: 1 2', 'libre: 3 4 5 6 7']);
    expect(seVen(alPaso('entrar-y-volver', 1))).toEqual(['marco-0: 1 2', 'marco-1: 3', 'libre: 4 5 6 7']);
  });
  it('baja hasta lo más hondo, y se queda ahí para ver lo que se ha soltado', () => {
    const hondo = alPaso('entrar-y-volver', 10);
    expect(seVen(hondo)).toEqual(['marco-1: 3 4', 'marco-2: 5 6 7 8', 'marco-3: 9']);
    expect(pieza(hondo, 'pila')?.explicacion).toMatch(
      / Hay 16 bytes más arriba, de las llamadas más antiguas\.$/u,
    );
    expect(seVen(alPaso('entrar-y-volver', 200))).toEqual(['marco-0: 2', 'libre: 3 4 5 6 7 8']);
  });
  it('un marco que no cabe desaparece entero, y dice lo mismo que ocupaba', () => {
    const hondo = avanzar(con(SALUDA_CON_CANARIO), 14);
    expect(seVen(hondo)).toEqual(['marco-2: 5 6 7 8 9 10', 'marco-3: 11']);
    expect(pieza(hondo, 'marco-0')?.valor).toBe('16 bytes');
    expect(pieza(hondo, 'marco-1')?.valor).toBe('16 bytes');
  });
  it('al volver sube lo justo para enseñar entero el marco en marcha', () => {
    const enMain = avanzar(con(SALUDA_CON_CANARIO, 'Ada'), 24);
    expect(enMain.marcos.at(-1)?.funcion).toBe('main');
    expect(seVen(enMain)).toEqual(['marco-1: 3 4', 'libre: 5 6 7 8 9']);
  });
  it('lo que entra en la página o sale de ella no cuenta como un cambio', () => {
    const [suceso] = motor.reducir(alPaso('entrar-y-volver', 9), EJECUTAR).sucesos;
    const nombradas = suceso === undefined ? [] : (motor.narrar(suceso).piezas ?? []);
    expect(nombradas).toContain('palabra-9');
    expect(nombradas).not.toContain('palabra-1');
  });
});

describe('las palabras y los bytes', () => {
  const dentro = alPaso('entrar-y-volver', 1);
  it('la dirección de vuelta dice por dónde se seguirá', () => {
    expect(pieza(dentro, 'palabra-3')).toMatchObject({
      nombre: '0x7fffffffdfe8, vuelta de main',
      valor: '0x401005',
      padre: 'marco-1',
      termino: 'direccion-de-vuelta',
      relaciones: [],
    });
    expect(pieza(dentro, 'palabra-3')?.explicacion).toMatch(
      /apiló el `call`\. Se seguirá por `movl %eax, %edi`\.$/u,
    );
  });
  it('y apunta a esa línea si se está viendo', () => {
    expect(pieza(alPaso('factorial', 13), 'palabra-5')).toMatchObject({
      nombre: '0x7fffffffdfd8, vuelta de factorial',
      relaciones: [{ tipo: 'apunta', hacia: 'linea-14' }],
    });
  });
  it('solo hay que devolver los registros que una función no puede cambiar', () => {
    const guardado = (registro: string) =>
      pieza(avanzar(con(`pushq %${registro}\nnop`), 1), 'palabra-3')?.explicacion;
    for (const registro of ['rbx', 'rbp', 'r12', 'r13', 'r14', 'r15']) {
      expect(guardado(registro)).toBe(
        `El valor que tenía \`${registro}\` en la función que ha llamado. Hay que devolvérselo antes de volver.`,
      );
    }
    for (const registro of ['rax', 'rcx', 'rdx', 'rsi', 'rdi', 'r8', 'r9', 'r10', 'r11']) {
      expect(guardado(registro)).toBe(
        `Una copia de lo que había en \`${registro}\`. Quien la ha guardado puede recogerla en el registro que quiera.`,
      );
    }
  });
  it('lo que queda por debajo de la cima está libre y conserva su valor', () => {
    const despues = alPaso('entrar-y-volver', 200);
    expect(pieza(despues, 'palabra-3')).toMatchObject({
      nombre: '0x7fffffffdfe8, libre',
      valor: '0x401005',
      padre: 'libre',
      relaciones: [],
    });
  });
  it('cada byte está en su dirección, con el de menos peso delante', () => {
    expect(pieza(dentro, 'byte-3-0')).toMatchObject({
      nombre: '0x7fffffffdfe8',
      valor: '05',
      padre: 'palabra-3',
      explicacion: 'El byte que hay en 0x7fffffffdfe8. Es el de menos peso de los ocho.',
    });
    expect(pieza(dentro, 'byte-3-1')?.valor).toBe('10');
    expect(pieza(dentro, 'byte-3-2')).toMatchObject({
      valor: '40',
      explicacion: 'El byte que hay en 0x7fffffffdfea. Leído como texto es `@`.',
    });
    expect(pieza(dentro, 'byte-3-7')?.explicacion).toMatch(/Es el de más peso de los ocho\.$/u);
  });
  it('fuera de la pila no hay nada que mirar', () => {
    const fuera = ['palabra-0', 'palabra-15', 'byte-0-0', 'byte-15-0', 'byte-3-8', 'marco-9', 'nada'];
    expect(fuera.map((id) => pieza(dentro, id))).toEqual(fuera.map(() => null));
    expect(pieza(dentro, 'palabra-14')).not.toBeNull();
  });
});

/** Cómo acaba el programa con un nombre de tantas letras: el código de salida o la señal. */
function acabaCon(programa: string, letras: number): number | string {
  const ultimo = final(avanzar(con(programa, 'A'.repeat(letras))));
  if (ultimo === null) return 'sigue';
  if (ultimo.tipo === 'termina') return ultimo.codigo;
  return ultimo.tipo === 'muere' ? ultimo.senal : 'no sabe';
}

const lineaDelContador = ({ maquina, programa }: Estado): string | undefined =>
  programa.lineas.find(({ direccion }) => BigInt(direccion) === BigInt(`0x${maquina.pc}`))?.texto;

describe('un nombre demasiado largo', () => {
  it('sin canario, el cero de la letra 24 ya cambia la dirección de vuelta', () => {
    expect([15, 16, 23].map((letras) => acabaCon(SALUDA, letras))).toEqual([0, 0, 0]);
    const veintitres = avanzar(con(SALUDA, 'A'.repeat(23)), 15);
    const veinticuatro = avanzar(con(SALUDA, 'A'.repeat(24)), 15);
    expect(enUso(veintitres).join()).toContain('rbp guardado, pisado');
    expect(enUso(veintitres).join()).not.toContain('vuelta de saluda, pisado');
    expect(enUso(veinticuatro).join()).toContain('vuelta de saluda, pisado');
  });
  it('con canario hacen falta 25, porque antes hay relleno y su primer byte es un cero', () => {
    expect([16, 23, 24, 25, 32].map((letras) => acabaCon(SALUDA_CON_CANARIO, letras))).toEqual([
      0, 0, 0, 134, 134,
    ]);
  });
  // Con 64 letras se llena lo que se dibuja de la pila, y con 80, si hay canario. Linux acaba igual que con 48.
  it('por muchas letras que lleguen, muere al volver o lo para el canario, como en Linux', () => {
    for (const letras of [48, 63, 64, 79, 80, 200, 4096, 5000]) {
      const sin = avanzar(con(SALUDA, 'A'.repeat(letras)));
      expect(final(sin)).toMatchObject({ tipo: 'muere', senal: 'SIGSEGV' });
      expect(lineaDelContador(sin)).toBe('ret');
      expect(aLaVista(sin).nombre).toBe('saluda');
      expect(acabaCon(SALUDA_CON_CANARIO, letras)).toBe(134);
    }
  });
  it('lo que hay por encima de lo que se dibuja no se puede mirar', () => {
    const lleno = avanzar(con(SALUDA, 'A'.repeat(200)), 15);
    expect(pieza(lleno, 'palabra-1')?.valor).toBe('0x4141414141414141');
    expect(['palabra-0', 'byte-0-0', 'palabra--1'].map((id) => pieza(lleno, id))).toEqual([null, null, null]);
    expect(pieza(lleno, 'marco-0')?.valor).toBe('16 bytes');
  });
  it('quien elige la dirección elige a dónde se vuelve', () => {
    const { programa } = con(SALUDA);
    const destino = programa.etiquetas.find(({ nombre }) => nombre === 'nadie_la_llama')?.direccion ?? 0;
    const bytes = [0, 8, 16].map(
      (lugar) => `\\x${((destino >> lugar) & 0xff).toString(16).padStart(2, '0')}`,
    );
    const ataque = `${'A'.repeat(24)}${bytes.join('')}`;
    expect(final(avanzar(con(SALUDA, ataque)))).toEqual({ tipo: 'termina', codigo: 42 });
    expect(final(avanzar(con(SALUDA_CON_CANARIO, `${'A'.repeat(16)}${ataque}`)))).toEqual({
      tipo: 'termina',
      codigo: 134,
    });
  });
  it('cuenta que una dirección de vuelta ha cambiado, una sola vez', () => {
    const avisos: string[] = [];
    let estado = con(SALUDA, 'A'.repeat(32));
    while (motor.siguiente(estado) !== null) {
      const texto = contar(estado);
      if (texto.includes('ha cambiado una dirección de vuelta')) avisos.push(texto);
      estado = motor.reducir(estado, EJECUTAR).estado;
    }
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain('`syscall`');
  });
  it('señala el canario mientras está en la pila', () => {
    const puesto = avanzar(con(SALUDA_CON_CANARIO, 'Ada'), 11);
    expect(enUso(puesto).join()).toContain('canario: 0x59c52a14e8b87400');
  });
});

describe('cuando no se puede seguir', () => {
  it('dice que el programa ha acabado', () => {
    const acabado = alPaso('factorial', 200);
    expect(contar(acabado)).toBe('El programa se ha acabado y ya no ejecuta nada.');
    expect(motor.reducir(acabado, EJECUTAR).estado).toBe(acabado);
  });
  it('dice en qué línea está el error', () => {
    const roto = con('nop\ncall nada');
    expect(motor.siguiente(roto)).toBeNull();
    expect(contar(roto)).toBe('El programa no se puede ensamblar. Línea 2: No hay ninguna etiqueta «nada».');
  });
  it('anuncia lo que viene', () => {
    expect(motor.describir(EJECUTAR, con('nop'))).toBe('Ejecuta `nop`');
    expect(motor.describir(EJECUTAR, avanzar(con('nop'), 1))).toBe('Busca la instrucción siguiente');
  });
});

describe('los invariantes', () => {
  const [cima, vueltas] = motor.invariantes;
  const pisada = avanzar(con(SALUDA, 'A'.repeat(32)), 14);
  it('la cima tiene que estar en la pila', () => {
    expect(cima?.seCumple(con('nop'))).toBe(true);
    const fuera = avanzar(con('movq $8, %rsp\nnop'), 1);
    expect(cima?.seCumple(fuera)).toBe(false);
    expect(cima?.seCumple(avanzar(con('addq $16, %rsp\nnop'), 1))).toBe(true);
    expect(cima?.seCumple(avanzar(con('addq $24, %rsp\nnop'), 1))).toBe(false);
  });
  it('las direcciones de vuelta no cambian, salvo en la escena que lo busca', () => {
    expect(vueltas?.seCumple(alPaso('factorial', 20))).toBe(true);
    expect(vueltas?.seCumple(pisada)).toBe(false);
    expect(vueltas?.exigible?.(pisada)).toBe(false);
    expect(vueltas?.exigible?.({ ...pisada, sinRed: false })).toBe(true);
  });
});
