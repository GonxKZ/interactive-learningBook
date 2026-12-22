/**
 * Lo que cada escena promete enseñar tiene que ocurrir en ella. Aquí se comprueba con sus páginas y sus
 * cuentas, y también que las frases de la explicación que hablan de una página concreta digan la verdad.
 */
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import { escenariosDeReemplazo, type EscenarioDeReemplazo } from './escenarios.ts';
import { motorDeReemplazo, type EstadoDeReemplazo } from './motor.ts';

const { reducir, siguiente } = motorDeReemplazo;

function escena(id: string): EscenarioDeReemplazo {
  const encontrada = escenariosDeReemplazo.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
}

function terminar(una: EscenarioDeReemplazo): EstadoDeReemplazo {
  let estado = partidaDe(motorDeReemplazo, una);
  let pasos = 0;
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    estado = reducir(estado, accion).estado;
    pasos += 1;
  }
  expect(pasos).toBeLessThanOrEqual(una.horizonte);
  return estado;
}

function lasDos(id: string): readonly [EstadoDeReemplazo, EstadoDeReemplazo] {
  const una = escena(id);
  const otra = escenaComparada(una);
  if (otra === null) throw new Error(`«${id}» no compara nada`);
  return [terminar(una), terminar(otra)];
}

/** «1!» es un fallo, «1.» un acierto y «4!-2» un fallo que echa a la 2. */
const historia = ({ atendidas }: EstadoDeReemplazo): string =>
  atendidas
    .map(({ pagina, resultado, expulsada }) =>
      resultado === 'acierto'
        ? `${pagina}.`
        : `${pagina}!${expulsada === null ? '' : `-${expulsada.pagina}`}`,
    )
    .join(' ');

function respuesta(id: string): { readonly opcion: string; readonly explicacion: string } {
  const una = escena(id);
  const contestada = responderEscena(motorDeReemplazo, una);
  if (contestada?.clase !== 'respondida') throw new Error(`«${id}» se queda sin respuesta`);
  return {
    opcion: una.prediccion?.opciones[contestada.opcion] ?? '',
    explicacion: contestada.explicacion,
  };
}

it('las escenas se llaman como las citan los capítulos', () => {
  expect(escenariosDeReemplazo.map(({ id }) => id)).toEqual([
    'mas-sitio-y-peor',
    'el-reloj',
    'prefiere-las-limpias',
    'contra-el-que-sabe-el-futuro',
    'olvidar-las-sucias',
    'falta-un-solo-marco',
    'conjunto-de-trabajo',
    'todo-el-dia-moviendo-paginas',
    'libre',
  ]);
});

describe('mas-sitio-y-peor', () => {
  it('FIFO falla más con cuatro marcos: echa cada página justo antes de que se vuelva a pedir', () => {
    const [tres, cuatro] = lasDos('mas-sitio-y-peor');
    expect(historia(tres)).toBe('1! 2! 3! 4!-1 1!-2 2!-3 5!-4 1. 2. 3!-1 4!-2 5.');
    expect(historia(cuatro)).toBe('1! 2! 3! 4! 1. 2. 5!-1 1!-2 2!-3 3!-4 4!-5 5!-1');
    const { opcion, explicacion } = respuesta('mas-sitio-y-peor');
    expect(opcion).toBe('La de cuatro');
    expect(explicacion).toContain('Con tres marcos hay 9 fallos y con cuatro, 10');
  });
});

describe('el-reloj', () => {
  it('el reloj no echa nunca la página que más se pide, y FIFO sí', () => {
    const [reloj, fifo] = lasDos('el-reloj');
    expect(historia(reloj)).toBe('2! 1! 3! 1. 4!-2 1. 5!-3 1. 6!-4 1. 7!-5 1.');
    expect(historia(fifo)).toBe('2! 1! 3! 1. 4!-2 1. 5!-1 1!-3 6!-4 1. 7!-5 1.');
    expect(respuesta('el-reloj').opcion).toBe('FIFO la echa y el reloj no');
  });

  it('empieza con la memoria llena, justo antes de tener que elegir', () => {
    const partida = partidaDe(motorDeReemplazo, escena('el-reloj'));
    expect(partida.marcos.every((marco) => marco !== null)).toBe(true);
    expect(partida.enCurso).toBeNull();
  });
});

describe('prefiere-las-limpias', () => {
  it('una echa la 1, que está sucia, y la otra la 2, que está limpia', () => {
    const [conBit, simple] = lasDos('prefiere-las-limpias');
    expect(historia(conBit)).toBe('1! 2! 3! 4!-2 1. 2!-3');
    expect(historia(simple)).toBe('1! 2! 3! 4!-1 1!-2 2!-3');
    expect([conBit.cuentas.escriturasEnDisco, simple.cuentas.escriturasEnDisco]).toEqual([0, 1]);
    const { opcion, explicacion } = respuesta('prefiere-las-limpias');
    expect(opcion).toBe('La que mira el bit de modificada echa la 2; la otra, la 1');
    expect(explicacion).toContain('50 ms');
    expect(explicacion).toContain('70 ms');
  });
});

describe('contra-el-que-sabe-el-futuro', () => {
  it('al llegar la 4, la óptima echa la 2, que no vuelve, y FIFO la 1, que se pide a continuación', () => {
    const [optima, fifo] = lasDos('contra-el-que-sabe-el-futuro');
    expect(historia(optima)).toBe('1! 2! 3! 1. 4!-2 1. 3. 5!-1 3. 4.');
    expect(historia(fifo)).toBe('1! 2! 3! 1. 4!-1 1!-2 3. 5!-3 3!-4 4!-1');
    const { opcion, explicacion } = respuesta('contra-el-que-sabe-el-futuro');
    expect(opcion).toBe('La 2');
    expect(explicacion).toContain('5 fallos');
    expect(explicacion).toContain('8');
  });
});

describe('olvidar-las-sucias', () => {
  it('la página 1 vuelve del disco sin lo que se escribió en ella', () => {
    const [olvidando, guardando] = lasDos('olvidar-las-sucias');
    const uno = (estado: EstadoDeReemplazo) => estado.marcos.find((marco) => marco?.pagina === 1)?.version;
    expect([uno(olvidando), uno(guardando)]).toEqual([0, 1]);
    expect(olvidando.cuentas.ns).toBeLessThan(guardando.cuentas.ns);
    expect(respuesta('olvidar-las-sucias').opcion).toBe('Lo que tenía antes de la escritura');
  });
});

describe('falta-un-solo-marco', () => {
  it('con un marco de menos falla todas las veces, y con el que falta, ninguna desde la segunda vuelta', () => {
    const [cuatro, cinco] = lasDos('falta-un-solo-marco');
    expect(cuatro.cuentas).toMatchObject({ aciertos: 0, fallos: 15 });
    expect(cinco.cuentas).toMatchObject({ aciertos: 10, fallos: 5, lecturasDeDisco: 0 });
    expect(respuesta('falta-un-solo-marco').opcion).toBe('Cinco: fallan todas las peticiones');
  });
});

describe('conjunto-de-trabajo', () => {
  it('con la ventana de 2 falla en cada petición de la primera fase, aunque sobren marcos', () => {
    const [tres, dos] = lasDos('conjunto-de-trabajo');
    expect(historia(tres)).toBe('1! 2! 3! 1. 2. 3. 1. 2. 3. 4! 5! 4. 5. 4. 5.');
    expect(historia(dos)).toBe('1! 2! 3! 1! 2! 3! 1! 2! 3! 4! 5! 4. 5. 4. 5.');
    expect(dos.marcos.filter((marco) => marco === null)).toHaveLength(2);
    expect(respuesta('conjunto-de-trabajo').opcion).toBe('La de 3 falla tres veces y la de 2, las nueve');
  });
});

describe('todo-el-dia-moviendo-paginas', () => {
  it('los cuatro a la vez fallan siempre; de tres en tres, solo al cargar cada proceso', () => {
    const [cuatro, tres] = lasDos('todo-el-dia-moviendo-paginas');
    expect(cuatro.cuentas).toMatchObject({ aciertos: 0, fallos: 48 });
    expect(tres.cuentas).toMatchObject({ aciertos: 32, fallos: 16 });
    expect(respuesta('todo-el-dia-moviendo-paginas').opcion).toBe('Tres a la vez, y el cuarto espera');
  });

  it('si el lector suspende un proceso a mitad, los otros tres dejan de fallar', () => {
    let estado = partidaDe(motorDeReemplazo, escena('todo-el-dia-moviendo-paginas'));
    const avanzar = (veces: number) => {
      for (let vez = 0; vez < veces; vez += 1) estado = reducir(estado, { tipo: 'peticion-entera' }).estado;
    };
    avanzar(16);
    estado = reducir(estado, { tipo: 'suspender', proceso: 'D' }).estado;
    avanzar(12);
    const fallos = estado.cuentas.fallos;
    avanzar(12);
    expect(estado.cuentas.fallos).toBe(fallos);
  });
});

describe('las preguntas se contestan mirando los finales, salga lo que salga', () => {
  const alReves = (id: string) => {
    const una = escena(id);
    const { comparar } = una;
    if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
    const invertida: EscenarioDeReemplazo = {
      ...una,
      configuracion: comparar.configuracion,
      comparar: { ...comparar, configuracion: una.configuracion },
    };
    const contestada = responderEscena(motorDeReemplazo, invertida);
    return contestada?.clase === 'respondida' ? una.prediccion?.opciones[contestada.opcion] : contestada;
  };
  const iguales = (id: string) => {
    const una = escena(id);
    const { comparar } = una;
    if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
    const repetida = { ...una, comparar: { ...comparar, configuracion: una.configuracion } };
    const contestada = responderEscena(motorDeReemplazo, repetida);
    return contestada?.clase === 'respondida' ? una.prediccion?.opciones[contestada.opcion] : contestada;
  };

  it.each([
    ['mas-sitio-y-peor', 'La de tres', 'Las dos fallan lo mismo'],
    ['el-reloj', 'El reloj la echa y FIFO no', 'Ninguna de las dos la echa'],
    [
      'conjunto-de-trabajo',
      'La de 2 falla tres veces y la de 3, las nueve',
      'Tres veces cada una: solo falla la primera vez que se pide cada página',
    ],
    [
      'todo-el-dia-moviendo-paginas',
      'Los cuatro a la vez, porque todos avanzan',
      'Tardan lo mismo: las peticiones son las mismas',
    ],
  ])('en «%s», con las historias cambiadas y con dos iguales', (id, cambiadas, repetidas) => {
    expect(alReves(id)).toBe(cambiadas);
    expect(iguales(id)).toBe(repetidas);
  });
});
