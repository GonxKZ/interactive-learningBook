import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { combinacion, conArticulo, describir, narrar } from './palabras.ts';

const configuracion: Configuracion = {
  semilla: 1,
  cuantas: 4,
  reparto: 'parecidas',
  bytesDeDibujo: 16,
  consulta: ['posicion'],
  grupo: false,
  bitsDeGeneracion: 12,
  guion: [],
};
const inicial = motor.iniciar(configuracion);
const gasto = { copias: 2, bytes: 2048, lineas: 1 };

describe('describir', () => {
  it.each<[Accion, string]>([
    [{ tipo: 'poner', indice: 3, componente: 'veneno' }, 'Poner el veneno a la entidad 3'],
    [{ tipo: 'quitar', indice: 0, componente: 'vida' }, 'Quitar la vida a la entidad 0'],
    [{ tipo: 'crear', componentes: ['posicion', 'dibujo'] }, 'Crear una entidad con la posición y el dibujo'],
    [{ tipo: 'crear', componentes: [] }, 'Crear una entidad con nada'],
    [{ tipo: 'destruir', indice: 2 }, 'Destruir la entidad 2'],
    [{ tipo: 'rafaga', cambios: 1 }, 'Poner o quitar 1 veneno al azar'],
    [{ tipo: 'rafaga', cambios: 50 }, 'Poner o quitar 50 venenos al azar'],
    [{ tipo: 'consultar' }, 'Pasar a la siguiente entidad de la consulta'],
    [{ tipo: 'apuntar', indice: 1 }, 'Guardarse quién es la entidad 1'],
    [{ tipo: 'usar', apunte: 0 }, 'Buscar a la del apunte 1'],
    [{ tipo: 'seguir' }, 'El guion se ha acabado'],
  ])('%j', (accion, texto) => {
    expect(describir(accion, inicial)).toBe(texto);
  });

  it('seguir es lo que toque en el guion', () => {
    const conGuion = motor.iniciar({ ...configuracion, guion: [{ tipo: 'destruir', indice: 2 }] });
    expect(describir({ tipo: 'seguir' }, conGuion)).toBe('Destruir la entidad 2');
  });
});

describe('los nombres', () => {
  it('una tabla se llama como lo que tiene', () => {
    expect(combinacion(['posicion', 'vida'])).toBe('posición + vida');
    expect(combinacion([])).toBe('sin nada');
    expect(conArticulo(['posicion', 'velocidad', 'dibujo'])).toBe('la posición, la velocidad y el dibujo');
  });
});

describe('narrar', () => {
  it.each<[Suceso, string, readonly string[] | undefined]>([
    [{ tipo: 'acabado' }, 'El guion se ha acabado. Lo que venga ahora lo decides tú.', undefined],
    [
      { tipo: 'orden', orden: 'poner', indice: 3, componente: 'veneno' },
      'A la entidad 3 se le pone el veneno.',
      ['entidad-3'],
    ],
    [
      { tipo: 'orden', orden: 'quitar', indice: 3, componente: 'vida' },
      'A la entidad 3 se le quita la vida.',
      ['entidad-3'],
    ],
    [
      { tipo: 'no-procede', motivo: 'ya-lo-tiene', indice: 1, componente: 'vida' },
      'No se puede: la entidad 1 ya tiene la vida.',
      undefined,
    ],
    [
      { tipo: 'no-procede', motivo: 'no-lo-tiene', indice: 1, componente: 'dibujo' },
      'No se puede: la entidad 1 no tiene el dibujo.',
      undefined,
    ],
    [
      { tipo: 'no-procede', motivo: 'no-existe', indice: 9, componente: null },
      'No se puede: no hay nadie con el índice 9.',
      undefined,
    ],
    [
      { tipo: 'no-procede', motivo: 'no-cabe', indice: 0, componente: null },
      'No se puede: no cabe nadie más en esta mesa.',
      undefined,
    ],
    [
      { tipo: 'puesto', indice: 3, componente: 'veneno', lugar: 2, entra: false },
      'En los conjuntos, el veneno se escribe al final del suyo, en el lugar 2. No se mueve nada más.',
      ['dispersos/veneno'],
    ],
    [
      { tipo: 'puesto', indice: 3, componente: 'veneno', lugar: 2, entra: true },
      'En los conjuntos, el veneno se escribe al final del suyo, en el lugar 2.',
      ['dispersos/veneno'],
    ],
    [
      { tipo: 'quitado', indice: 3, componente: 'veneno', lugar: 2, tapa: null, bytes: 0 },
      'En el conjunto del veneno era la última. Basta con acortarlo.',
      ['dispersos/veneno'],
    ],
    [
      { tipo: 'quitado', indice: 3, componente: 'vida', lugar: 2, tapa: 5, bytes: 4 },
      'En el conjunto de la vida queda un hueco en el lugar 2. Lo tapa la última, la entidad 5, y se copian 4 bytes.',
      ['dispersos/vida'],
    ],
    [
      { tipo: 'en-el-grupo', entra: true, indice: 3, cuantas: 1, bytes: 0 },
      'Con esto la entidad 3 tiene todo lo del grupo. Ha quedado justo en su sitio, y no se copia nada. Es la primera.',
      ['grupo'],
    ],
    [
      { tipo: 'en-el-grupo', entra: true, indice: 3, cuantas: 4, bytes: 16 },
      'Con esto la entidad 3 tiene todo lo del grupo. Pasa delante en cada conjunto, y se copian 16 bytes. Ya son 4.',
      ['grupo'],
    ],
    [
      { tipo: 'en-el-grupo', entra: false, indice: 3, cuantas: 2, bytes: 32 },
      'La entidad 3 deja de tenerlo todo y sale del grupo. Se cambia por la última de dentro, y se copian 32 bytes. Dentro quedan 2.',
      ['grupo'],
    ],
    [
      { tipo: 'en-el-grupo', entra: false, indice: 3, cuantas: 1, bytes: 0 },
      'La entidad 3 deja de tenerlo todo y sale del grupo. Era la última de dentro, y no se copia nada. Dentro queda una.',
      ['grupo'],
    ],
    [
      { tipo: 'en-el-grupo', entra: false, indice: 3, cuantas: 0, bytes: 0 },
      'La entidad 3 deja de tenerlo todo y sale del grupo. Era la última de dentro, y no se copia nada. Dentro no queda ninguna.',
      ['grupo'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'crear', cuantos: 3, bytes: 0, delGrupo: null },
      'Se escribe al final de 3 conjuntos. No se mueve nada más.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'crear', cuantos: 3, bytes: 0, delGrupo: 0 },
      'Se escribe al final de 3 conjuntos. Tiene todo lo del grupo y ha quedado justo en su sitio: no se copia nada.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'crear', cuantos: 3, bytes: 16, delGrupo: 16 },
      'Se escribe al final de 3 conjuntos. Tiene todo lo del grupo, y para pasar delante se copian 16 bytes.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'destruir', cuantos: 4, bytes: 36, delGrupo: null },
      'Hay que sacarla de 4 conjuntos. Para tapar los huecos con las últimas se copian 36 bytes.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'destruir', cuantos: 1, bytes: 8, delGrupo: null },
      'Hay que sacarla de 1 conjunto. Para tapar el hueco con la última se copian 8 bytes.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'destruir', cuantos: 4, bytes: 60, delGrupo: 24 },
      'Hay que sacarla de 4 conjuntos. Para salir del grupo y tapar los huecos con las últimas se copian 60 bytes.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'destruir', cuantos: 2, bytes: 24, delGrupo: 24 },
      'Hay que sacarla de 2 conjuntos. Para salir del grupo se copian 24 bytes.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'destruir', cuantos: 2, bytes: 0, delGrupo: 0 },
      'Hay que sacarla de 2 conjuntos. En todos era la última, y no se copia nada.',
      ['dispersos'],
    ],
    [
      { tipo: 'en-los-conjuntos', orden: 'destruir', cuantos: 1, bytes: 0, delGrupo: null },
      'Hay que sacarla de 1 conjunto. Era la última, y no se copia nada.',
      ['dispersos'],
    ],
    [
      { tipo: 'tabla-nueva', tabla: 4, componentes: ['posicion', 'vida'], encaja: false },
      'Es la primera que tiene justo la posición y la vida: se crea la tabla 4. La consulta guardada la mira y no le sirve.',
      ['tabla-4'],
    ],
    [
      { tipo: 'tabla-nueva', tabla: 4, componentes: [], encaja: true },
      'Es la primera que no tiene nada: se crea la tabla 4. La consulta guardada la mira y le sirve, y la añade a su lista.',
      ['tabla-4'],
    ],
    [
      { tipo: 'mudanza', indice: 3, desde: null, hacia: 1, fila: 0, equipaje: 0 },
      'En las tablas, la entidad 3 es la fila 0 de la tabla 1.',
      ['tabla-1'],
    ],
    [
      { tipo: 'mudanza', indice: 3, desde: 0, hacia: 1, fila: 6, equipaje: 36 },
      'En las tablas, la entidad 3 se muda de la tabla 0 a la fila 6 de la tabla 1. Con ella va todo lo que ya tenía: 36 bytes.',
      ['tabla-1'],
    ],
    [
      { tipo: 'mudanza', indice: 3, desde: 0, hacia: 1, fila: 6, equipaje: 0 },
      'En las tablas, la entidad 3 se muda de la tabla 0 a la fila 6 de la tabla 1. No tenía nada más que llevarse.',
      ['tabla-1'],
    ],
    [
      { tipo: 'hueco', tabla: 0, fila: 2, tapa: 7, bytes: 36 },
      'En la tabla 0 queda libre la fila 2. La tapa la última, la entidad 7, y se copian otros 36 bytes.',
      ['tabla-0'],
    ],
    [
      { tipo: 'nace', indice: 4, generacion: 2, reciclada: true },
      'Nace una entidad en el índice 4, que estaba libre. Es la generación 2 de ese índice.',
      ['entidad-4'],
    ],
    [
      { tipo: 'nace', indice: 4, generacion: 0, reciclada: false },
      'Nace una entidad en el índice 4, que no había usado nadie.',
      ['entidad-4'],
    ],
    [
      { tipo: 'nace', indice: 4, generacion: null, reciclada: true },
      'Nace una entidad en el índice 4, que estaba libre.',
      ['entidad-4'],
    ],
    [
      { tipo: 'muere', indice: 4, generacion: null },
      'Se destruye la entidad 4. Su índice queda libre.',
      ['entidades'],
    ],
    [
      { tipo: 'apuntada', indice: 3, generacion: null, apunte: 0 },
      'Alguien se guarda un apunte: índice 3.',
      ['apuntes'],
    ],
    [
      { tipo: 'muere', indice: 4, generacion: 3 },
      'Se destruye la entidad 4. Su índice queda libre, y quien lo ocupe después será de la generación 3.',
      ['entidades'],
    ],
    [
      { tipo: 'rafaga', cambios: 0, dispersos: gasto, tablas: gasto },
      'No queda ninguna entidad a la que cambiarle nada.',
      ['dispersos', 'tablas'],
    ],
    [
      { tipo: 'rafaga', cambios: 50, dispersos: gasto, tablas: { copias: 1, bytes: 4, lineas: 3 } },
      '50 cambios. Los conjuntos: 2 copias (2 KiB) en 1 línea. Las tablas: 1 copia (4 bytes) en 3 líneas.',
      ['dispersos', 'tablas'],
    ],
    [
      {
        tipo: 'parada',
        lado: 'dispersos',
        indice: 3,
        encaja: true,
        preguntas: [],
        falta: null,
        conGrupo: true,
      },
      'En los conjuntos, la entidad 3 está en el grupo: lo tiene todo y no hay que preguntar nada.',
      ['consulta'],
    ],
    [
      {
        tipo: 'parada',
        lado: 'dispersos',
        indice: 3,
        encaja: true,
        preguntas: [],
        falta: null,
        conGrupo: false,
      },
      'En los conjuntos, la entidad 3: no hay más conjuntos a los que preguntar. Lo tiene todo.',
      ['consulta'],
    ],
    [
      {
        tipo: 'parada',
        lado: 'dispersos',
        indice: 3,
        encaja: false,
        preguntas: ['posicion', 'vida'],
        falta: 'vida',
        conGrupo: false,
      },
      'En los conjuntos, la entidad 3: se pregunta por la posición y la vida. No tiene la vida, y se sigue con otra.',
      ['consulta'],
    ],
    [
      { tipo: 'parada-en-tabla', indice: 3, tabla: 1, fila: 0 },
      'En las tablas, la entidad 3 es la fila 0 de la tabla 1. Todas las de esa tabla lo tienen todo.',
      ['consulta'],
    ],
    [
      { tipo: 'consulta-acabada', encontradas: 1, dispersos: 9, tablas: 4 },
      'La consulta ha encontrado 1 entidad. Los conjuntos han leído 9 líneas y las tablas, 4.',
      ['consulta'],
    ],
    [
      { tipo: 'apuntada', indice: 3, generacion: 1, apunte: 0 },
      'Alguien se guarda un apunte: 3 · generación 1.',
      ['apuntes'],
    ],
    [
      { tipo: 'usado', indice: 3, suya: 0, ahora: 0, destino: 'la-suya', bits: 12 },
      'En el índice 3 sigue la misma entidad. El apunte vale.',
      ['apuntes'],
    ],
    [
      { tipo: 'usado', indice: 3, suya: 0, ahora: null, destino: 'nadie', bits: 12 },
      'En el índice 3 ya no hay nadie. El apunte no lleva a ningún sitio, y el programa lo sabe.',
      ['apuntes'],
    ],
    [
      { tipo: 'usado', indice: 3, suya: 0, ahora: 1, destino: 'nadie', bits: 12 },
      'En el índice 3 hay otra: el apunte es de la generación 0 y la de ahora es la 1. El programa ve que no coinciden y no la toca.',
      ['apuntes'],
    ],
    [
      { tipo: 'usado', indice: 3, suya: 0, ahora: 0, destino: 'otra', bits: 0 },
      'El índice 3 se ha reciclado y lo ocupa otra entidad. Sin generación no hay manera de notarlo, y el programa le hace a esta lo que iba para la primera.',
      ['apuntes'],
    ],
    [
      { tipo: 'usado', indice: 3, suya: 0, ahora: 0, destino: 'otra', bits: 2 },
      'El índice 3 se ha reciclado tantas veces que la generación ha dado la vuelta: vuelve a ser la 0. El programa cree que es la misma, y es otra.',
      ['apuntes'],
    ],
  ])('%j', (suceso, texto, piezas) => {
    expect(narrar(suceso)).toEqual(piezas === undefined ? { texto } : { texto, piezas });
  });
});
