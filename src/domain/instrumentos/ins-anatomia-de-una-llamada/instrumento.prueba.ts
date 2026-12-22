import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLaLlamada } from './instrumento.ts';
import type { Configuracion, Estado } from './maquina.ts';
import { TODAS, examinar } from './piezas.ts';

const { motor, escenarios } = mesaDeLaLlamada;
const SALUDO: Configuracion = {
  peticion: 'write',
  descriptor: 1,
  direccion: 'texto',
  cuantos: 5,
  comprueba: true,
};

const escena = (id: string): (typeof escenarios)[number] => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

interface Contado {
  readonly estado: Estado;
  readonly textos: readonly string[];
  readonly anuncios: readonly string[];
}

/** Da pasos hasta el final, o los que se le pidan, y devuelve lo que se ha dicho antes y después de cada uno. */
function contar(cambio: Partial<Configuracion>, pasos = 40): Contado {
  let estado = motor.iniciar({ ...SALUDO, ...cambio });
  const textos: string[] = [];
  const anuncios: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    anuncios.push(motor.describir(accion, estado));
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = despues;
  }
  return { estado, textos, anuncios };
}

const resumir = (estado: Estado): readonly string[] =>
  TODAS.flatMap((id) => {
    const pieza = examinar(estado, id);
    if (pieza === null) return [];
    const lazos = pieza.relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`).join(', ');
    return [`${pieza.padre ?? '·'} > ${pieza.id}: ${pieza.valor}${lazos === '' ? '' : ` (${lazos})`}`];
  });

probarMesa(mesaDeLaLlamada, { espacioCompleto: true });

describe('las escenas', () => {
  it('el capítulo cita «saluda», y el ejercicio, la que se llama «Libre»', () => {
    expect(escenarios[0].id).toBe('saluda');
    expect(escenarios.at(-1)).toMatchObject({ id: 'libre', titulo: 'Libre' });
  });

  it.each([
    ['saluda', 1, '`rcx`'],
    ['numero-que-no-existe', 2, '−38'],
    ['archivo-cerrado', 0, '−9'],
    ['direccion-prohibida', 1, 'otro usuario'],
    ['de-mas', 2, '45'],
  ])('«%s» se contesta con la opción %i', (id, opcion, palabra) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(palabra);
  });
});

describe('lo que se cuenta', () => {
  it('de un saludo entero', () => {
    const { textos, anuncios } = contar({});
    expect(textos).toEqual([
      'El programa pone 1 en `rax`. Es el número de la petición, `write`.',
      'El programa pone 1 en `rdi`. Es el descriptor por el que quiere escribir.',
      'El programa pone `0x402000` en `rsi`. Es la dirección de lo que quiere escribir.',
      'El programa pone 5 en `rdx`. Son los bytes que hay que escribir.',
      '`syscall` sube al nivel 0 y salta al núcleo. En `rcx` queda la dirección de vuelta, `0x401018`, y en `r11`, las banderas. Lo que hubiera en esos dos registros se ha perdido.',
      'El núcleo copia los registros del programa en su propia pila. Hasta ahora no podía usar ninguno sin estropearlo.',
      'El núcleo busca el 1 en su tabla de peticiones y encuentra `write`.',
      'El núcleo busca el descriptor 1 entre los que tiene abiertos este programa y encuentra la pantalla.',
      'La dirección es del programa. El núcleo copia 5 bytes de allí en su memoria.',
      'El núcleo manda 5 bytes a la pantalla y apunta un 5 como respuesta, en el sitio de `rax`.',
      'El núcleo devuelve a los registros los valores que guardó. En `rax` va la respuesta.',
      '`sysret` baja al nivel 3 y vuelve a la dirección que hay en `rcx`. El programa encuentra un 5 en `rax`.',
      'La función de la biblioteca ve que 5 no es un error y lo devuelve tal cual.',
    ]);
    expect(anuncios).toEqual([
      'El programa ejecuta `movl $1, %eax`',
      'El programa ejecuta `movl $1, %edi`',
      'El programa ejecuta `leaq texto(%rip), %rsi`',
      'El programa ejecuta `movl $5, %edx`',
      'El programa ejecuta `syscall`',
      'El núcleo guarda los registros del programa',
      'El núcleo busca el número de la petición',
      'El núcleo busca el descriptor',
      'El núcleo va a por los bytes',
      'El núcleo escribe en la pantalla',
      'El núcleo restaura los registros',
      'El núcleo ejecuta `sysret`',
      'La biblioteca mira la respuesta',
    ]);
  });

  it.each([
    [
      { peticion: 'inventada' },
      'El núcleo busca el 9999 en su tabla de peticiones y no hay nada. Contesta −38, `ENOSYS`, sin mirar los demás registros.',
    ],
    [
      { descriptor: 7 },
      'Este programa no tiene ningún descriptor 7. El núcleo contesta −9, `EBADF`, y no llega a mirar la dirección.',
    ],
    [
      { direccion: 'ocho' },
      'En la dirección `0x8` no hay nada del programa. El núcleo contesta −14, `EFAULT`, y no copia ningún byte.',
    ],
    [
      { direccion: 'ocho' },
      'La función de la biblioteca ve que −14 es un error. Guarda 14 en `errno` y devuelve −1.',
    ],
    [
      { direccion: 'nucleo', comprueba: false },
      'El núcleo no mira de quién es la dirección. Copia 5 bytes de su propia memoria como si fueran del programa.',
    ],
    [
      { direccion: 'ocho', comprueba: false },
      'El núcleo usa la dirección `0x8` sin mirarla, y allí no hay nada. La excepción la ha provocado él, y se para el ordenador entero.',
    ],
    [
      { peticion: 'getpid' },
      'El núcleo apunta como respuesta 4137, el número de este proceso. No le han hecho falta argumentos.',
    ],
    [{ peticion: 'exit' }, 'El núcleo termina el proceso. De esta petición no se vuelve.'],
  ] as const)('de %o', (cambio, texto) => {
    expect(contar(cambio).textos).toContain(texto);
  });

  it.each([
    [{}, 'La función ya ha devuelto su resultado. No queda nada por hacer.'],
    [{ peticion: 'exit' }, 'El proceso ya no existe.'],
    [{ direccion: 'ocho', comprueba: false }, 'El ordenador está parado.'],
  ] as const)('cuando ya ha terminado, con %o', (cambio, texto) => {
    const { estado } = contar(cambio);
    const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'paso' });
    expect(despues).toBe(estado);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([texto]);
  });
});

describe('las piezas', () => {
  it('antes de empezar', () => {
    expect(resumir(contar({}, 0).estado)).toEqual([
      '· > programa: va por `movl $1, %eax`',
      '· > procesador: ejecuta el programa',
      '· > nucleo: parado',
      '· > memoria: 20 bytes con algo escrito',
      '· > pantalla: vacía',
      'procesador > procesador/nivel: 3, el de los programas',
      ...['rax', 'rdi', 'rsi', 'rdx', 'rcx', 'r11'].map((nombre) => `procesador > registro-${nombre}: 0`),
      'nucleo > nucleo/tabla: 1, 39 y 60',
      'nucleo > nucleo/descriptores: 1 y 2 (apunta pantalla)',
    ]);
  });

  it('con los registros guardados y los bytes copiados', () => {
    expect(resumir(contar({}, 9).estado)).toEqual([
      '· > programa: espera la respuesta (espera nucleo)',
      '· > procesador: ejecuta el núcleo',
      '· > nucleo: el núcleo escribe en la pantalla',
      '· > memoria: 20 bytes con algo escrito',
      '· > pantalla: vacía',
      'procesador > procesador/nivel: 0, el del núcleo',
      'procesador > registro-rax: 1 (apunta nucleo/tabla)',
      'procesador > registro-rdi: 1 (apunta nucleo/descriptores)',
      'procesador > registro-rsi: `0x402000` (apunta memoria)',
      'procesador > registro-rdx: 5 (describe memoria)',
      'procesador > registro-rcx: `0x401018` (apunta programa)',
      'procesador > registro-r11: `0x206`',
      'nucleo > nucleo/tabla: 1, 39 y 60',
      'nucleo > nucleo/descriptores: 1 y 2 (apunta pantalla)',
      'nucleo > nucleo/guardados: `rax` = 1 (copia procesador)',
      'nucleo > nucleo/bufer: `hola⏎` (copia memoria)',
    ]);
  });

  it('al final, con un error y con lo que ha salido', () => {
    expect(examinar(contar({}).estado, 'pantalla')).toMatchObject({ valor: '`hola⏎`' });
    expect(examinar(contar({}).estado, 'programa')).toMatchObject({ valor: 'ha recibido 5' });
    expect(examinar(contar({ descriptor: 7 }).estado, 'programa')).toMatchObject({
      valor: 'ha recibido −1, y `errno` vale 9',
    });
    expect(examinar(contar({ peticion: 'exit' }).estado, 'programa')).toMatchObject({ valor: 'terminado' });
    expect(examinar(contar({ direccion: 'ocho', comprueba: false }).estado, 'procesador')).toMatchObject({
      valor: 'parado',
    });
    expect(examinar(contar({ cuantos: 50 }).estado, 'pantalla')?.valor).toBe(
      '`hola⏎clave=tortilla⏎` y 30 ceros',
    );
  });

  it('no hay ninguna con otro nombre', () => {
    expect(examinar(contar({}, 0).estado, 'registro-rbx')).toBeNull();
    expect(examinar(contar({}, 0).estado, 'nucleo/bufer')).toBeNull();
  });
});
