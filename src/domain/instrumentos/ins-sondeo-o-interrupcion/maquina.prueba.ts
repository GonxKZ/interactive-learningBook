import { describe, expect, it } from 'vitest';
import {
  CAPACIDAD,
  COSTE_DE_ENTRAR,
  COSTE_DE_TRATAR,
  DURACION,
  ESPERA_MAXIMA,
  MAYOR_AYUNO,
  avisa,
  dar,
  dejaCorrer,
  haTerminado,
  iniciar,
  tareaDe,
} from './maquina.ts';
import type { Configuracion, Estado, Estrategia, Hecho } from './maquina.ts';

function jugar(configuracion: Configuracion, pasos = Infinity): { estado: Estado; hechos: readonly Hecho[] } {
  let estado = iniciar(configuracion);
  const hechos: Hecho[] = [];
  while (!haTerminado(estado) && hechos.length < pasos) {
    const siguiente = dar(estado);
    estado = siguiente.estado;
    hechos.push(siguiente.hecho);
  }
  return { estado, hechos };
}

const acabar = (estrategia: Estrategia, cada: number): Estado => jugar({ estrategia, cada }).estado;
const tareas = (configuracion: Configuracion, pasos: number): readonly string[] =>
  jugar(configuracion, pasos).hechos.map(({ tarea, cuanto }) => `${tarea} ${cuanto}`);

describe('lo que pasan los programas sin correr', () => {
  const mayorAyuno = (configuracion: Configuracion): number => {
    let mayor = 0;
    for (let estado = iniciar(configuracion); !haTerminado(estado); estado = dar(estado).estado)
      mayor = Math.max(mayor, dar(estado).estado.ayuno);
    return mayor;
  };
  const ritmos = Array.from({ length: 64 }, (_, i) => i + 1);

  it.each(['interrupcion', 'sondeo', 'agrupar', 'mezcla'] as const)(
    'con «%s» es poco justo a los ritmos en los que se promete',
    (estrategia) => {
      for (const cada of ritmos)
        expect(mayorAyuno({ estrategia, cada }) <= MAYOR_AYUNO, `cada ${cada}`).toBe(
          dejaCorrer({ estrategia, cada }),
        );
    },
  );

  it('al mezclar se llega al tope y no se pasa', () => {
    expect(Math.max(...ritmos.map((cada) => mayorAyuno({ estrategia: 'mezcla', cada })))).toBe(MAYOR_AYUNO);
  });

  it('vuelve a cero cuando corren', () => {
    const { estado } = jugar({ estrategia: 'interrupcion', cada: 8 }, 3);
    expect(estado.ayuno).toBe(COSTE_DE_ENTRAR + COSTE_DE_TRATAR);
    expect(dar(estado).estado.ayuno).toBe(0);
  });
});

describe('un aviso por paquete', () => {
  it('con sitio de sobra, atiende, trata y deja correr a los programas', () => {
    expect(tareas({ estrategia: 'interrupcion', cada: 16 }, 6)).toEqual([
      'calcular 16',
      'entrar 4',
      'tratar 2',
      'calcular 10',
      'entrar 4',
      'tratar 2',
    ]);
  });

  it('los programas se quedan sin nada cuando el ritmo iguala lo que cuesta cada paquete', () => {
    const justo = COSTE_DE_ENTRAR + COSTE_DE_TRATAR;
    const { tiempo, tratados } = acabar('interrupcion', justo);
    // Solo corren hasta que llega el primero.
    expect(tiempo.calcular).toBe(justo);
    expect(tratados).toBeGreaterThan(20);
    expect(acabar('interrupcion', justo + 1).tiempo.calcular).toBeGreaterThan(justo + 1);
  });

  it('si llegan tan deprisa como se atienden, el procesador no para y no trata ninguno', () => {
    const { estado, hechos } = jugar({ estrategia: 'interrupcion', cada: COSTE_DE_ENTRAR });
    expect(estado).toMatchObject({ tratados: 0, llegados: DURACION / COSTE_DE_ENTRAR });
    expect(estado.perdidos).toBeGreaterThan(0);
    expect(hechos.slice(1).every(({ tarea }) => tarea === 'entrar')).toBe(true);
    // Al final entra para nada, porque no tiene dónde guardar lo que recoge.
    expect(hechos.at(-1)).toMatchObject({ paquetes: 0, perdidas: 1 });
    expect(estado.enElNucleo).toHaveLength(CAPACIDAD);
    expect(estado.enElAparato).toHaveLength(CAPACIDAD);
  });
});

describe('preguntar siempre', () => {
  it('no deja nada para los programas, lleguen muchos o pocos', () => {
    for (const cada of [2, 8, 64]) expect(acabar('sondeo', cada).tiempo.calcular).toBe(0);
  });

  it('pregunta sin parar hasta que hay algo, lo recoge y lo trata', () => {
    expect(tareas({ estrategia: 'sondeo', cada: 10 }, 4)).toEqual([
      'preguntar 10',
      'tratar 2',
      'preguntar 8',
      'tratar 2',
    ]);
  });

  it('se entera antes que nadie', () => {
    expect(acabar('sondeo', 16).mayorEspera).toBe(COSTE_DE_TRATAR);
    expect(acabar('interrupcion', 16).mayorEspera).toBe(COSTE_DE_ENTRAR + COSTE_DE_TRATAR);
  });
});

describe('un aviso por grupo', () => {
  it('avisa al juntar cuatro', () => {
    expect(tareas({ estrategia: 'agrupar', cada: 8 }, 9)).toEqual([
      'calcular 8',
      'calcular 8',
      'calcular 8',
      'calcular 8',
      'entrar 4',
      'tratar 2',
      'tratar 2',
      'tratar 2',
      'tratar 2',
    ]);
  });

  it('o cuando el primero lleva demasiado esperando', () => {
    const { estado } = jugar({ estrategia: 'agrupar', cada: 32 }, 3);
    expect(estado).toMatchObject({ ahora: 32 + ESPERA_MAXIMA, enElAparato: [32, 64] });
    expect(avisa(estado)).toBe(true);
    expect(tareaDe(estado)).toBe('entrar');
  });
});

describe('un aviso y después preguntar', () => {
  it('apaga los avisos con el primero, trata los que haya, cede un rato y sigue', () => {
    expect(tareas({ estrategia: 'mezcla', cada: 2 }, 12)).toEqual([
      'calcular 2',
      'entrar 4',
      'tratar 2',
      'preguntar 1',
      'tratar 2',
      'tratar 2',
      'tratar 2',
      'calcular 4',
      'preguntar 1',
      'tratar 2',
      'tratar 2',
      'tratar 2',
    ]);
  });

  it('vuelve a encender los avisos cuando pregunta y no hay nada', () => {
    const { estado, hechos } = jugar({ estrategia: 'mezcla', cada: 20 }, 4);
    expect(hechos.at(-1)).toMatchObject({ tarea: 'preguntar', paquetes: 0 });
    expect(estado.preguntando).toBe(false);
    expect(tareaDe(estado)).toBe('calcular');
  });

  it('los programas corren algo a cualquier ritmo', () => {
    for (const cada of [1, 2, 3, 4, 5, 6])
      expect(acabar('mezcla', cada).tiempo.calcular).toBeGreaterThan(cada);
  });

  it('dice cuándo cede el procesador aunque quede trabajo', () => {
    const { hechos } = jugar({ estrategia: 'mezcla', cada: 2 });
    expect(hechos.some(({ cede }) => cede)).toBe(true);
    expect(jugar({ estrategia: 'interrupcion', cada: 8 }).hechos.some(({ cede }) => cede)).toBe(false);
  });
});

it('pasado el final no ocurre nada más', () => {
  const { estado } = jugar({ estrategia: 'interrupcion', cada: 8 });
  expect(estado.ahora).toBe(DURACION);
  expect(dar(estado)).toMatchObject({ estado, hecho: { cuanto: 0, llegadas: 0, perdidas: 0 } });
});
