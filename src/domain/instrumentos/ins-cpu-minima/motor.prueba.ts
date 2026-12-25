import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLaCpuMinima } from './instrumento.ts';
import { desensamblar, ensamblar, MANDOS_SUELTOS } from './maquina.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

function dar(
  configuracion: Configuracion,
  acciones: readonly Accion[],
): { estado: Estado; textos: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const transicion = motor.reducir(estado, accion);
    ({ estado } = transicion);
    textos.push(...transicion.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
}

const SUMA: Configuracion = {
  memoria: ensamblar(['LOAD 10', 'ADD 11', 'STORE 12', 'HALT', 0, 0, 0, 0, 0, 0, 5, 3]),
};
const ciclo: Accion = { tipo: 'ciclo' };
const orden: Accion = { tipo: 'orden' };

describe('lo que cuenta la máquina', () => {
  it('dice en cada ciclo qué número ha viajado y adónde', () => {
    expect(dar(SUMA, [ciclo, ciclo, ciclo]).textos).toEqual([
      'La celda 0 contiene 26, que pasa al registro de instrucción y se lee «LOAD 10». El contador pasa a 1.',
      'La celda 10 contiene 5, que pasa al registro de dato.',
      'El acumulador copia el dato y pasa a valer 5.',
    ]);
  });

  it('un paso de una orden entera cuenta sus tres ciclos', () => {
    const { estado, textos } = dar(SUMA, [orden, orden, orden]);
    expect(textos).toHaveLength(9);
    expect(estado.maquina.memoria[12]).toBe(8);
    expect(textos.at(-1)).toBe('La celda 12 pasa a valer 8.');
  });

  it('al pararse dice por qué, y después no hace nada más', () => {
    const { estado, textos } = dar({ memoria: [0] }, [orden, ciclo]);
    expect(textos.slice(-2)).toEqual([
      'La orden es HALT, y la máquina se para.',
      'La máquina está parada. Para volver a empezar hay que arrancarla.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(dar({ memoria: [0xf0] }, [orden]).textos.at(-1)).toBe(
      'Ninguna orden tiene el código 15, y la máquina se para.',
    );
  });

  it('un salto condicional cuenta por qué salta o por qué no', () => {
    const programa = (dato: number): Configuracion => ({
      memoria: ensamblar(['LOAD 5', 'JZ 3', 0, 'HALT', 0, dato]),
    });
    expect(dar(programa(0), [orden, orden]).textos.at(-1)).toBe(
      'El acumulador es 0, así que el contador salta a 3.',
    );
    expect(dar(programa(4), [orden, orden]).textos.at(-1)).toBe(
      'El acumulador no es 0, así que se sigue por la orden siguiente.',
    );
  });
});

describe('lo que dicen los botones', () => {
  it('el ciclo dice qué fase viene', () => {
    const { estado } = dar(SUMA, [ciclo]);
    expect(motor.describir(ciclo, estado)).toBe('Un ciclo. La máquina mira qué pide y trae el dato');
    expect(motor.describir(orden, estado)).toBe('Una orden entera');
    expect(motor.describir({ tipo: 'escribe', celda: 3, valor: 9 }, estado)).toBe('Pon un 9 en la celda 3');
    expect(motor.reloj?.momento(estado)).toBe(1);
    expect(motor.reloj?.describir(4)).toBe('ciclo 4');
  });

  it('cuenta lo que hacen las órdenes que no traen ningún dato', () => {
    expect(dar({ memoria: ensamblar(['STORE 3']) }, [ciclo, ciclo]).textos.at(-1)).toBe(
      'La orden es STORE 3, que no necesita traer ningún dato.',
    );
    expect(dar({ memoria: [0xf0] }, [ciclo, ciclo]).textos.at(-1)).toBe(
      'En el registro de instrucción hay un código 15, que no es de ninguna orden.',
    );
    expect(dar({ memoria: ensamblar(['JUMP 7']) }, [orden]).textos.at(-1)).toBe('El contador salta a 7.');
    expect(dar(SUMA, [orden, orden]).textos.at(-1)).toBe(
      'La ALU suma 5 y 3, y el acumulador pasa a valer 8.',
    );
  });
});

describe('lo que puede hacer el lector', () => {
  it('cambia una celda con la máquina en marcha', () => {
    const { estado, textos } = dar(SUMA, [orden, { tipo: 'escribe', celda: 11, valor: 9 }, orden]);
    expect(textos).toContain('Alguien pone un 9 en la celda 11.');
    expect(estado.maquina.acumulador).toBe(14);
  });

  it.each([
    [{ tipo: 'escribe', celda: 16, valor: 1 }, 'No hay ninguna celda 16. Van de la 0 a la 15.'],
    [{ tipo: 'escribe', celda: 3, valor: 256 }, 'En una celda caben números de 0 a 255, y 256 no cabe.'],
    [{ tipo: 'escribe', celda: 10, valor: 5 }, 'La celda 10 ya valía 5.'],
    [
      { tipo: 'a-mano', mandos: MANDOS_SUELTOS },
      'Así no cambia nada. No se usa la memoria, ni la ALU, ni el contador.',
    ],
    // La dirección ya está puesta, y sin que la memoria lea o escriba da lo mismo.
    [
      { tipo: 'a-mano', mandos: { ...MANDOS_SUELTOS, direccion: 'contador' } },
      'Así no cambia nada. No se usa la memoria, ni la ALU, ni el contador.',
    ],
  ] as const)('%j se rechaza y dice por qué', (accion, texto) => {
    const inicial = motor.iniciar(SUMA);
    const { estado, sucesos } = motor.reducir(inicial, accion);
    expect(estado).toBe(inicial);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([texto]);
  });

  it('en la escena a mano no hay unidad de control que valga', () => {
    const { textos } = dar({ memoria: [], aMano: true }, [ciclo]);
    expect(textos).toEqual(['Aquí no hay unidad de control. Los mandos los mueves tú.']);
  });
});

describe('las piezas', () => {
  it('una celda se puede leer como número y como orden', () => {
    const celda = motor.examinar(motor.iniciar(SUMA), 'memoria/celda-0');
    expect(celda?.valor).toBe('26');
    expect(celda?.explicacion).toContain(desensamblar(26));
  });

  it('el contador apunta a la celda de la que saldrá la próxima orden', () => {
    const { estado } = dar(SUMA, [ciclo]);
    expect(motor.examinar(estado, 'contador')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'memoria/celda-1',
      'memoria',
    ]);
  });
});

describe('la máquina se abre hasta las puertas', () => {
  const { estado } = dar(SUMA, [orden, ciclo, ciclo]);

  it('la ALU son ocho cifras, y cada cifra, diez NAND y un multiplexor', () => {
    const alu = motor.examinar(estado, 'alu');
    expect(alu?.valor).toBe('suma: sale 8');
    expect(alu?.partes).toHaveLength(8);
    const cifra = motor.examinar(estado, 'alu/cifra-0');
    expect(cifra?.partes).toHaveLength(11);
    expect(cifra?.explicacion).toBe(
      'Le entran un 1 del acumulador, un 1 del dato y ningún acarreo. Saca un 0 y se lleva una.',
    );
  });

  it('una NAND dice de dónde le llegan sus entradas y qué vale ahora', () => {
    const puerta = motor.examinar(estado, 'alu/cifra-1/suma');
    expect(puerta).toMatchObject({ nombre: 'NAND de la suma', padre: 'alu/cifra-1', valor: '0' });
    expect(puerta?.relaciones.map(({ hacia }) => hacia)).toEqual(['alu/cifra-1/elige']);
    expect(motor.examinar(estado, 'alu/cifra-0/acarreo')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'alu/cifra-1',
    ]);
  });
});

describe('lo que se lee en cada pieza', () => {
  const inicial = motor.iniciar(SUMA);
  const { estado: conOrden } = dar(SUMA, [ciclo]);

  it('la memoria enseña sus dieciséis celdas, y cada una, sus dos lecturas', () => {
    expect(motor.examinar(inicial, 'memoria')).toMatchObject({ valor: '16 celdas', termino: 'memoria' });
    expect(motor.examinar(inicial, 'memoria')?.partes).toEqual(
      Array.from({ length: 16 }, (_, celda) => `memoria/celda-${celda}`),
    );
    expect(motor.examinar(inicial, 'memoria/celda-10')).toMatchObject({
      padre: 'memoria',
      nombre: 'Celda 10',
      explicacion: 'Su dirección es 10 y contiene 5. Si el contador llega aquí, se leerá como «HALT».',
    });
    expect(motor.examinar(motor.iniciar({ memoria: [255] }), 'memoria/celda-0')?.explicacion).toBe(
      'Su dirección es 0 y contiene 255. Si el contador llegara aquí, la máquina no sabría qué hacer con ella.',
    );
    expect(motor.examinar(inicial, 'memoria/celda-16')).toBeNull();
  });

  it('la instrucción se parte en su código y su dirección', () => {
    expect(motor.examinar(conOrden, 'instruccion')).toMatchObject({
      valor: '26',
      explicacion: 'Guarda la última orden buscada. El número 26 se lee «LOAD 10».',
      partes: ['instruccion/codigo', 'instruccion/direccion'],
    });
    expect(motor.examinar(conOrden, 'instruccion/codigo')).toMatchObject({
      padre: 'instruccion',
      valor: '1',
      explicacion: 'Las cuatro cifras altas de la orden. Es el código de LOAD.',
      relaciones: [{ tipo: 'alimenta', hacia: 'control' }],
    });
    expect(motor.examinar(conOrden, 'instruccion/direccion')).toMatchObject({
      valor: '10',
      relaciones: [
        { tipo: 'apunta', hacia: 'memoria/celda-10' },
        { tipo: 'alimenta', hacia: 'memoria' },
        { tipo: 'alimenta', hacia: 'contador' },
      ],
    });
    const { estado: rara } = dar({ memoria: [0xf0] }, [ciclo]);
    expect(motor.examinar(rara, 'instruccion/codigo')?.explicacion).toBe(
      'Las cuatro cifras altas de la orden. Ninguna orden tiene ese código.',
    );
  });

  it('la unidad de control dice en qué fase está y a quién gobierna en ese ciclo', () => {
    const gobierna = (estado: Estado) =>
      motor.examinar(estado, 'control')?.relaciones.map(({ hacia, explicacion }) => [hacia, explicacion]);
    expect(motor.examinar(inicial, 'control')).toMatchObject({
      nombre: 'Unidad de control',
      valor: 'busca la orden',
    });
    expect(gobierna(inicial)).toEqual([
      ['memoria', 'Le pide el contenido de una celda.'],
      ['instruccion', 'Le manda copiar lo que sale de la memoria.'],
      ['contador', 'Le manda pasar a la celda siguiente.'],
    ]);
    expect(gobierna(conOrden)).toEqual([
      ['memoria', 'Le pide el contenido de una celda.'],
      ['dato', 'Le manda copiar lo que sale de la memoria.'],
    ]);
    const { estado: porCargar } = dar(SUMA, [ciclo, ciclo]);
    expect(gobierna(porCargar)).toEqual([
      ['alu', 'Le dice qué operación toca.'],
      ['acumulador', 'Le manda copiar lo que sale de la ALU.'],
    ]);
    const { estado: porGuardar } = dar(SUMA, [orden, orden, ciclo, ciclo]);
    expect(gobierna(porGuardar)).toEqual([['memoria', 'Le manda guardar el acumulador.']]);
    const { estado: porSaltar } = dar({ memoria: ensamblar(['JUMP 3']) }, [ciclo, ciclo]);
    expect(gobierna(porSaltar)).toEqual([['contador', 'Le manda saltar.']]);
    const { estado: parada } = dar({ memoria: [0] }, [orden]);
    expect(motor.examinar(parada, 'control')?.valor).toBe('parada');
    expect(gobierna(parada)).toEqual([]);
  });

  it('a mano, quien mueve los mandos es el lector', () => {
    const control = motor.examinar(motor.iniciar({ memoria: [], aMano: true }), 'control');
    expect(control).toMatchObject({ nombre: 'Tú, en los mandos', valor: 'a mano', relaciones: [] });
  });

  it('la bandera de cero dice si el acumulador vale 0', () => {
    expect(motor.examinar(inicial, 'cero')?.valor).toBe('1');
    const { estado } = dar(SUMA, [orden]);
    expect(motor.examinar(estado, 'cero')).toMatchObject({ valor: '0', relaciones: [{ hacia: 'control' }] });
    expect(motor.examinar(estado, 'acumulador')).toMatchObject({
      valor: '5',
      relaciones: [{ hacia: 'alu' }, { hacia: 'cero' }, { hacia: 'memoria' }],
    });
    expect(motor.examinar(estado, 'dato')).toMatchObject({ valor: '5', relaciones: [{ hacia: 'alu' }] });
  });

  it('la ALU dice cuándo no la mira nadie, y su última cifra no le pasa el acarreo a ninguna', () => {
    expect(motor.examinar(inicial, 'alu')).toMatchObject({
      valor: 'nadie mira su salida',
      relaciones: [{ hacia: 'acumulador' }],
    });
    expect(motor.examinar(inicial, 'alu/cifra-0')?.explicacion).toBe(
      'Le entran un 0 del acumulador, un 0 del dato y ningún acarreo. Saca un 0 y no se lleva ninguna.',
    );
    expect(motor.examinar(inicial, 'alu/cifra-6')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'alu/cifra-7',
    ]);
    expect(motor.examinar(inicial, 'alu/cifra-7')?.relaciones).toEqual([]);
    expect(motor.examinar(inicial, 'alu/cifra-7/acarreo')?.relaciones).toEqual([]);
    expect(motor.examinar(inicial, 'alu/cifra-8')).toBeNull();
    expect(motor.examinar(inicial, 'alu/cifra-0/nada')).toBeNull();
    expect(motor.examinar(inicial, 'nada')).toBeNull();
  });

  it('el multiplexor de cada cifra dice qué deja pasar', () => {
    const { estado: cargando } = dar(SUMA, [ciclo, ciclo]);
    expect(motor.examinar(cargando, 'alu')?.valor).toBe('deja pasar el dato: sale 5');
    expect(motor.examinar(cargando, 'alu/cifra-0/elige')).toMatchObject({
      padre: 'alu/cifra-0',
      valor: '1',
      explicacion: 'Tiene tres caminos y deja pasar uno. Ahora deja pasar la cifra del dato sin tocarla.',
      relaciones: [{ hacia: 'acumulador' }],
    });
    const { estado: conY } = dar({ memoria: ensamblar(['AND 1', 3]) }, [ciclo, ciclo]);
    expect(motor.examinar(conY, 'alu/cifra-0/elige')?.explicacion).toContain('la Y de las dos cifras');
    expect(motor.examinar(conY, 'alu/cifra-0/n1')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'alu/cifra-0/n2',
      'alu/cifra-0/n3',
      'alu/cifra-0/acarreo',
      'alu/cifra-0/y',
    ]);
  });
});

describe('las piezas que cambian en cada ciclo', () => {
  const cambian = (acciones: readonly Accion[]): readonly string[] => {
    const { estado } = dar(SUMA, acciones.slice(0, -1));
    const ultima = acciones.at(-1) ?? ciclo;
    return motor.reducir(estado, ultima).sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? []);
  };

  it('al buscar, el contador, la instrucción y el control', () => {
    expect(cambian([ciclo])).toEqual([
      'contador',
      'instruccion',
      'control',
      'instruccion/codigo',
      'instruccion/direccion',
    ]);
  });

  it('al guardar, la celda', () => {
    expect(cambian([orden, orden, ciclo, ciclo, ciclo])).toEqual(['control', 'memoria/celda-12']);
  });
});

describe('las comprobaciones que vigilan el motor', () => {
  const inicial = motor.iniciar(SUMA);
  const con = (cambio: Partial<Estado['maquina']>): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) =>
      seCumple({ ...inicial, maquina: { ...inicial.maquina, ...cambio } }),
    );

  it.each([
    [{}, [true, true, true]],
    [{ acumulador: 255 }, [true, true, true]],
    [{ acumulador: 256 }, [false, true, true]],
    [{ dato: -1 }, [false, true, true]],
    [{ instruccion: 0.5 }, [false, true, true]],
    [{ contador: 16 }, [true, false, true]],
    [{ contador: -1 }, [true, false, true]],
    [{ ciclo: 2, viajes: { ordenes: 1, datos: 1 } }, [true, true, true]],
    [{ ciclo: 1, viajes: { ordenes: 1, datos: 1 } }, [true, true, false]],
  ])('%j da %j', (cambio, esperado) => {
    expect(con(cambio)).toEqual(esperado);
  });
});

describe('a mano', () => {
  const vacia: Configuracion = { memoria: [0, 0, 0, 7], aMano: true };
  const mano = (mandos: Partial<typeof MANDOS_SUELTOS>): Accion => ({
    tipo: 'a-mano',
    mandos: { ...MANDOS_SUELTOS, ...mandos },
  });

  it.each([
    [
      { direccion: 3, memoria: 'lee', dato: true },
      'La celda 3 contiene 7, que pasa al registro de dato.',
      'Lee la celda 3',
    ],
    [{ direccion: 3, memoria: 'lee' }, 'La celda 3 contiene 7, y nadie lo copia.', 'Lee la celda 3'],
    [
      { direccion: 5, memoria: 'escribe' },
      'La celda 5 pasa a valer 0.',
      'Guarda el acumulador en la celda 5',
    ],
    [
      { direccion: 'contador', memoria: 'lee' },
      'La celda 0 contiene 0, y nadie lo copia.',
      'Lee la celda elegida',
    ],
    [{ alu: 'y' }, 'La ALU hace la Y de 0 y 0, y el acumulador pasa a valer 0.', 'La ALU hace la Y'],
    [{ contador: 'sube' }, 'El contador pasa a 1.', 'Mueve el contador'],
    [
      { memoria: 'lee' },
      'La memoria no sabe qué celda mirar, porque nadie le ha dado una dirección.',
      'Lee la celda elegida',
    ],
    [
      { direccion: 16, memoria: 'lee' },
      'No hay ninguna celda con ese número. Van de la 0 a la 15.',
      'Lee la celda 16',
    ],
    [
      { dato: true },
      'Un registro no puede copiar de la memoria si la memoria no está leyendo.',
      'Deja los mandos sueltos',
    ],
  ] as const)('%j', (mandos, texto, descripcion) => {
    const accion = mano(mandos);
    expect(dar(vacia, [accion]).textos).toEqual([texto]);
    expect(motor.describir(accion, motor.iniciar(vacia))).toBe(descripcion);
  });

  it('la suma de dos números cabe en cuatro ciclos si se lee el 3 mientras el 5 pasa al acumulador', () => {
    const lee = { memoria: 'lee', dato: true } as const;
    const { estado } = dar({ memoria: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 3], aMano: true }, [
      mano({ direccion: 10, ...lee }),
      mano({ direccion: 11, ...lee, alu: 'pasa' }),
      mano({ alu: 'suma' }),
      mano({ direccion: 12, memoria: 'escribe' }),
    ]);
    expect(estado.maquina.memoria[12]).toBe(8);
    expect(estado.maquina.ciclo).toBe(4);
  });

  it('el guion se gasta solo si el lector hace lo que tocaba', () => {
    const [primero, segundo] = [mano({ contador: 'sube' }), mano({ alu: 'pasa' })];
    if (primero.tipo !== 'a-mano' || segundo.tipo !== 'a-mano') throw new Error('no son mandos');
    const inicial = motor.iniciar({ ...vacia, guion: [primero.mandos, segundo.mandos] });
    expect(motor.siguiente(inicial)).toEqual(primero);
    expect(motor.siguiente(motor.reducir(inicial, primero).estado)).toEqual(segundo);
    expect(motor.siguiente(motor.reducir(inicial, segundo).estado)).toEqual(primero);
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['dos-numeros', '5'],
    ['sumar-una-lista', 'LOAD 15'],
    ['sin-el-cero', 'Se escribe encima de su propio programa y no se para'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDeLaCpuMinima.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });

  it('a mano, la suma queda en la celda 12 en cinco ciclos', () => {
    const escena = mesaDeLaCpuMinima.escenarios.find(({ id }) => id === 'mando-a-mano');
    if (escena === undefined) throw new Error('falta la escena');
    let estado = motor.iniciar(escena.configuracion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      ({ estado } = motor.reducir(estado, accion));
    expect(estado.maquina.memoria[12]).toBe(8);
    expect(estado.maquina.ciclo).toBe(5);
  });

  it('sin el cero, después de 92 órdenes está igual que después de 100, así que no se para nunca', () => {
    const escena = mesaDeLaCpuMinima.escenarios.find(({ id }) => id === 'sin-el-cero');
    const trasOrdenes = (cuantas: number): unknown => {
      const { maquina } = dar(
        escena?.configuracion ?? SUMA,
        Array.from({ length: cuantas }, () => orden),
      ).estado;
      const { memoria, contador, acumulador, fase, viajes } = maquina;
      expect(viajes.ordenes).toBe(cuantas);
      return { memoria, contador, acumulador, fase };
    };
    expect(trasOrdenes(92)).toEqual(trasOrdenes(100));
    expect(trasOrdenes(91)).not.toEqual(trasOrdenes(99));
  });

  it('siete por tres da veintiuno', () => {
    const escena = mesaDeLaCpuMinima.escenarios.find(({ id }) => id === 'siete-por-tres');
    const { estado } = dar(
      escena?.configuracion ?? SUMA,
      Array.from({ length: 24 }, () => orden),
    );
    expect(estado.maquina.memoria[13]).toBe(21);
    expect(estado.maquina.fase).toBe('parada');
  });
});
