import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLasTresPiezas } from './instrumento.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Configuracion, Estado } from './maquina.ts';

const { motor, escenarios } = mesaDeLasTresPiezas;
const TODO: Configuracion = {
  modos: true,
  puertas: true,
  reloj: true,
  turno: 'alternos',
  programaDeA: 'bucle',
};

const escena = (id: string): (typeof escenarios)[number] => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

/** Da pasos y devuelve el último estado y lo que se ha contado en cada uno. */
function contar(configuracion: Configuracion, pasos: number): { estado: Estado; textos: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const siguiente = motor.reducir(estado, { tipo: 'paso' });
    textos.push(...siguiente.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = siguiente.estado;
  }
  return { estado, textos };
}

probarMesa(mesaDeLasTresPiezas);

describe('las escenas que cita el capítulo', () => {
  it('existen con ese nombre, y la última se llama «Libre»', () => {
    expect(escenarios.map(({ id }) => id)).toEqual(
      expect.arrayContaining(['las-tres-piezas', 'siempre-el-mismo', 'libre']),
    );
    expect(escenarios.at(-1)?.titulo).toBe('Libre');
  });

  it('empiezan con las tres piezas puestas', () => {
    for (const { configuracion } of escenarios)
      expect(configuracion).toMatchObject({ modos: true, puertas: true, reloj: true });
  });

  it.each([
    ['las-tres-piezas', 2, 'bucle vacío'],
    ['apagar-el-reloj', 1, 'cierra'],
    ['por-la-mitad', 1, 'nivel 0'],
    ['siempre-el-mismo', 0, 'política'],
  ])('«%s» se contesta con la opción %i', (id, opcion, palabra) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(palabra);
  });
});

describe('las respuestas, con finales que ninguna escena alcanza', () => {
  type Hechas = readonly [a: number, b: number, cerrado?: boolean];
  const final = ([a, b, cerrado = false]: Hechas): Final<Estado> => {
    const estado = motor.iniciar(TODO);
    return {
      estado: { ...estado, a: { ...estado.a, hechas: a, cerrado }, b: { ...estado.b, hechas: b } },
      terminada: false,
    };
  };
  const responder = (id: string, una: Hechas, otra: Hechas): number => {
    const { prediccion } = escena(id);
    if (prediccion?.segun !== 'las-dos-historias') throw new Error(`«${id}» no compara dos historias`);
    return prediccion.correcta([final(una), final(otra)]);
  };

  it.each([
    ['las-tres-piezas', [4, 4], [4, 4], 0],
    ['las-tres-piezas', [4, 4], [4, 1], 1],
    ['las-tres-piezas', [4, 4], [9, 0], 2],
    ['apagar-el-reloj', [0, 9, true], [9, 0], 1],
    ['apagar-el-reloj', [4, 4], [9, 0], 0],
    ['apagar-el-reloj', [9, 0], [9, 0], 2],
    ['por-la-mitad', [0, 9], [9, 0], 1],
    ['por-la-mitad', [0, 9], [4, 4], 0],
    ['siempre-el-mismo', [9, 0], [4, 4], 0],
    ['siempre-el-mismo', [9, 2], [4, 4], 1],
    ['siempre-el-mismo', [4, 4], [4, 4], 2],
  ] as const)('«%s» con %j y %j es la opción %i', (id, una, otra, opcion) => {
    expect(responder(id, una, otra)).toBe(opcion);
  });
});

describe('lo que cuenta cada paso', () => {
  it('sigue la partida desde el arranque hasta el primer cambio de programa', () => {
    expect(contar(TODO, 12).textos).toEqual([
      'El núcleo apunta por qué direcciones se puede entrar en él. A partir de ahora no vale ninguna otra.',
      'El núcleo pone en marcha el reloj, que lo despertará cada 4 instrucciones de un programa.',
      'El núcleo elige el programa A, que es al que le toca.',
      'El núcleo carga los registros de A, baja al nivel 3 y suelta el procesador.',
      'A ejecuta `otra: jmp otra`.',
      'A ejecuta `otra: jmp otra`.',
      'A ejecuta `otra: jmp otra`.',
      'A ejecuta `otra: jmp otra`.',
      'Salta el reloj. El procesador deja el programa A donde está, sube al nivel 0 y entra en el núcleo por la puerta del reloj.',
      'El núcleo guarda los registros de A para que pueda seguir después por el mismo sitio.',
      'El núcleo elige el programa B, que es al que le toca.',
      'El núcleo carga los registros de B, baja al nivel 3 y suelta el procesador.',
    ]);
  });

  it('dice quién se niega y qué hace después el núcleo', () => {
    expect(contar({ ...TODO, programaDeA: 'cli' }, 7).textos.slice(4)).toEqual([
      'A intenta `cli` y el procesador se niega, porque está en el nivel 3. Entra en el núcleo por la puerta de los errores.',
      'El núcleo cierra A. Podría haber hecho otra cosa, porque esto ya no lo decide el procesador.',
      'El núcleo elige el programa B, porque A está cerrado.',
    ]);
  });

  it('cuenta la entrada por la mitad y el reloj que nadie oye', () => {
    const { textos } = contar({ ...TODO, puertas: false, programaDeA: 'apagar' }, 11);
    expect(textos[0]).toBe(
      'El núcleo apunta por dónde entran el reloj y los errores, y deja que cada programa elija por dónde entra él.',
    );
    expect(textos.slice(4)).toEqual([
      'A salta a `apagar_interrupciones`, una rutina del núcleo, y nadie mira por dónde entra. El procesador sube al nivel 0.',
      'La rutina del núcleo apaga las interrupciones, sin preguntar quién la ha llamado.',
      'La rutina termina y A sigue en su programa.',
      'A ejecuta `otra: jmp otra`.',
      'A ejecuta `otra: jmp otra`.',
      'A ejecuta `otra: jmp otra`.',
      'Salta el reloj y nadie lo oye, porque las interrupciones están apagadas. A sigue.',
    ]);
  });
});

describe('las piezas', () => {
  it('los registros de un programa están en el procesador mientras corre y en su sitio cuando espera', () => {
    const corriendo = contar(TODO, 4).estado;
    expect(motor.examinar(corriendo, 'registros-a')).toMatchObject({ padre: 'procesador' });
    expect(motor.examinar(corriendo, 'registros-b')).toMatchObject({ padre: 'programa-b' });
    const cambiando = contar(TODO, 10).estado;
    expect(motor.examinar(cambiando, 'registros-a')).toMatchObject({ padre: 'programa-a' });
  });

  it('un programa cerrado ya no tiene registros ni instrucción siguiente', () => {
    const { estado } = contar({ ...TODO, programaDeA: 'cli' }, 6);
    expect(motor.examinar(estado, 'registros-a')).toBeNull();
    expect(motor.examinar(estado, 'programa-a')).toMatchObject({ valor: 'cerrado', partes: [] });
  });

  it('dicen quién manda, con qué nivel y qué falta para el reloj', () => {
    const { estado } = contar(TODO, 6);
    expect(motor.examinar(estado, 'procesador')).toMatchObject({ valor: 'ejecuta A' });
    expect(motor.examinar(estado, 'procesador/nivel')).toMatchObject({ valor: '3, el de los programas' });
    expect(motor.examinar(estado, 'procesador/interrupciones')).toMatchObject({ valor: 'encendidas' });
    expect(motor.examinar(estado, 'procesador/reloj')).toMatchObject({ valor: 'faltan 2 instrucciones' });
    expect(motor.examinar(estado, 'nucleo')).toMatchObject({ valor: 'parado' });
    expect(motor.examinar(estado, 'otra-cosa')).toBeNull();
  });
});

describe('la tecla', () => {
  it('se cuenta igual si llega que si no la oye nadie', () => {
    const { estado } = contar({ ...TODO, reloj: false }, 6);
    const oida = motor.reducir(estado, { tipo: 'tecla' });
    expect(oida.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Alguien pulsa una tecla. El procesador deja el programa A, sube al nivel 0 y entra en el núcleo por la puerta del teclado.',
    ]);
    expect(motor.reducir(oida.estado, { tipo: 'tecla' }).sucesos.map((s) => motor.narrar(s).texto)).toEqual([
      'Alguien pulsa una tecla mientras trabaja el núcleo, que tiene las interrupciones apagadas. El aviso se queda esperando.',
    ]);
  });
});
