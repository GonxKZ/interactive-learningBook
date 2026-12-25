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
  desconfia: true,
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
    ['numero-que-no-existe', 0, '−38'],
    ['archivo-cerrado', 1, '−9'],
    ['direccion-prohibida', 0, 'otro usuario'],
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
      'El programa pone 1 en `rdi`. Es el descriptor por el que quiere escribir.',
      'El programa pone `0x402000` en `rsi`. Es la dirección de lo que quiere escribir.',
      'El programa pone 5 en `rdx`. Son los bytes que hay que escribir.',
      'El programa pone 1 en `rax`. Es el número de la petición, `write`.',
      '`syscall` sube al nivel 0 y salta al núcleo. En `rcx` queda la dirección de vuelta, `0x401018`, y en `r11`, las banderas. Lo que hubiera en esos dos registros se ha perdido.',
      '`syscall` ha dejado `rsp` como estaba, apuntando a la pila del programa. El núcleo lo apunta en un hueco que tiene para eso y pone la dirección de su pila.',
      'El núcleo copia los registros del programa en su pila. Hasta ahora no podía usar ninguno sin estropearlo.',
      'El núcleo busca el 1 en su tabla de peticiones y encuentra `write`.',
      'El núcleo busca el descriptor 1 entre los que tiene abiertos este programa y encuentra la pantalla.',
      'La dirección es del programa. El núcleo copia 5 bytes de allí en su memoria.',
      'El núcleo manda 5 bytes a la pantalla y apunta un 5 como respuesta, en el sitio de `rax`.',
      'El núcleo devuelve a los registros los valores que guardó, también a `rsp`. En `rax` va la respuesta.',
      '`sysret` baja al nivel 3, vuelve a la dirección que hay en `rcx` y recupera las banderas de `r11`. El programa encuentra un 5 en `rax`.',
      'La función de la biblioteca ve que 5 no es un error y lo devuelve tal cual.',
    ]);
    expect(anuncios).toEqual([
      'El programa ejecuta `movl $1, %edi`',
      'El programa ejecuta `leaq texto(%rip), %rsi`',
      'El programa ejecuta `movl $5, %edx`',
      'El programa ejecuta `movl $1, %eax`',
      'El programa ejecuta `syscall`',
      'El núcleo cambia de pila',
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
      'La dirección `0x8` podría ser del programa, así que el núcleo empieza a copiar. Allí no hay nada y salta una excepción. La rutina que copia está preparada para eso, y el núcleo contesta −14, `EFAULT`.',
    ],
    [
      { direccion: 'nucleo' },
      'La dirección `0xffffffff81000000` está en la mitad del núcleo, y ningún programa tiene nada allí. El núcleo contesta −14, `EFAULT`, sin tocarla.',
    ],
    [
      { cuantos: 5000 },
      'El núcleo copia 4096 bytes y ahí se acaba lo que tiene el programa. Le habían pedido 5000. Se queda con los que ha podido leer, y no lo cuenta como un error.',
    ],
    [{ cuantos: 0 }, 'No hay nada que copiar, así que la dirección da igual.'],
    [{ cuantos: 1 }, 'La dirección es del programa. El núcleo copia 1 byte de allí en su memoria.'],
    [
      { direccion: 'ocho' },
      'La función de la biblioteca ve que −14 es un error. Guarda 14 en `errno` y devuelve −1.',
    ],
    [
      { direccion: 'nucleo', desconfia: false },
      'El núcleo no mira de quién es la dirección. Copia 5 bytes de su propia memoria como si fueran del programa.',
    ],
    [
      { direccion: 'ocho', desconfia: false },
      'El núcleo lee en la dirección `0x8` como si fuera suya, y allí no hay nada. La excepción la ha provocado él, no tiene prevista ninguna salida y se estrella.',
    ],
    [
      { peticion: 'getpid' },
      'El núcleo apunta como respuesta 4137, el número de este proceso. No le han hecho falta argumentos.',
    ],
    [
      { peticion: 'exit' },
      'El núcleo termina este hilo. Como el programa no tiene otro, se acaba el proceso. De esta petición no se vuelve.',
    ],
  ] as const)('de %o', (cambio, texto) => {
    expect(contar(cambio).textos).toContain(texto);
  });

  it.each([
    [{}, 'La función ya ha devuelto su resultado. No queda nada por hacer.'],
    [{ peticion: 'exit' }, 'El proceso ya no existe.'],
    [{ direccion: 'ocho', desconfia: false }, 'El núcleo se ha estrellado. Nadie va a contestar.'],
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
      '· > programa: va por `movl $1, %edi`',
      '· > procesador: ejecuta el programa',
      '· > nucleo: parado',
      '· > pantalla: vacía',
      'programa > memoria: 20 bytes con algo escrito',
      'procesador > procesador/nivel: 3, el de los programas',
      ...['rax', 'rdi', 'rsi', 'rdx', 'rcx', 'r11'].map((nombre) => `procesador > registro-${nombre}: 0`),
      'procesador > registro-rsp: `0x7fffffffd6e0` (apunta programa)',
      'nucleo > nucleo/tabla: 1, 39 y 60',
      'nucleo > nucleo/descriptores: 1 y 2 (apunta pantalla)',
    ]);
  });

  it('con los registros guardados y los bytes copiados', () => {
    expect(resumir(contar({}, 10).estado)).toEqual([
      '· > programa: espera la respuesta (espera nucleo)',
      '· > procesador: ejecuta el núcleo',
      '· > nucleo: el núcleo escribe en la pantalla',
      '· > pantalla: vacía',
      'programa > memoria: 20 bytes con algo escrito',
      'procesador > procesador/nivel: 0, el del núcleo',
      'procesador > registro-rax: 1 (apunta nucleo/tabla)',
      'procesador > registro-rdi: 1 (apunta nucleo/descriptores)',
      'procesador > registro-rsi: `0x402000` (apunta memoria)',
      'procesador > registro-rdx: 5 (describe memoria)',
      'procesador > registro-rcx: `0x401018` (apunta programa)',
      'procesador > registro-r11: `0x202`',
      'procesador > registro-rsp: la pila del núcleo (apunta nucleo)',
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
    expect(examinar(contar({ direccion: 'ocho', desconfia: false }).estado, 'procesador')).toMatchObject({
      valor: 'el núcleo se ha estrellado',
    });
    expect(examinar(contar({}).estado, 'procesador')).toMatchObject({ valor: 'ejecuta el programa' });
    expect(examinar(contar({ peticion: 'exit' }).estado, 'procesador')).toMatchObject({
      valor: 'ejecuta otra cosa',
    });
    expect(examinar(contar({ cuantos: 50 }).estado, 'pantalla')?.valor).toBe(
      '`hola⏎clave=tortilla⏎` y 30 ceros',
    );
  });

  it('el hueco para `rsp` solo está ocupado entre que cambia de pila y que guarda los registros', () => {
    const huecos = [5, 6, 7].map((pasos) => examinar(contar({}, pasos).estado, 'nucleo/hueco')?.valor);
    expect(huecos).toEqual([undefined, '`0x7fffffffd6e0`', undefined]);
  });

  it('un dato malo no lleva a ninguna parte', () => {
    const lazos = (cambio: Partial<Configuracion>, id: string): readonly string[] =>
      examinar(contar(cambio, 4).estado, id)?.relaciones.map(({ hacia }) => hacia) ?? [];
    expect(lazos({ peticion: 'inventada' }, 'registro-rax')).toEqual([]);
    expect(lazos({ descriptor: 7 }, 'registro-rdi')).toEqual([]);
    expect(lazos({ direccion: 'ocho' }, 'registro-rsi')).toEqual([]);
    expect(lazos({ direccion: 'ocho' }, 'registro-rdx')).toEqual([]);
    expect(lazos({ direccion: 'nucleo' }, 'registro-rsi')).toEqual(['nucleo']);
    expect(lazos({ direccion: 'nucleo' }, 'registro-rdx')).toEqual(['nucleo']);
  });

  it('la copia de los registros deja de ser igual cuando lleva la respuesta', () => {
    const dice = (pasos: number): string | undefined =>
      examinar(contar({}, pasos).estado, 'nucleo/guardados')?.relaciones[0]?.explicacion;
    expect(dice(10)).toContain('tal como estaban al entrar');
    expect(dice(11)).toContain('con la respuesta en el sitio de `rax`');
  });

  it('no hay ninguna con otro nombre', () => {
    expect(examinar(contar({}, 0).estado, 'registro-rbx')).toBeNull();
    expect(examinar(contar({}, 0).estado, 'nucleo/bufer')).toBeNull();
  });
});
