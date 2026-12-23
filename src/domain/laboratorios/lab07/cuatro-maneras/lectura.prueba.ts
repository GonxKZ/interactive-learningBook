import { describe, expect, it } from 'vitest';
import { loQueSeLee } from '../comun/_pruebas/lectura.ts';
import { configurar, leer, UNICOS } from './_pruebas/programas.ts';
import { primerImpedimento } from './ambito.ts';
import { escribirPrograma } from './codigo.ts';
import { mesaDeCuatroManeras as mesa } from './mesa.ts';
import type { Accion, Configuracion, Instruccion, Lenguaje } from './tipos.ts';

const { motor } = mesa;
const TODOS = ['c', 'cpp', 'java', 'python', 'rust'] as const;
const ENTERA: Accion = { tipo: 'instruccion-entera' };
const AVANZAR: Accion = { tipo: 'avanzar' };
const PASA: Accion = { tipo: 'pasa-el-recolector' };
const escribir = (escrito: string): readonly Accion[] =>
  leer(escrito).map((instruccion) => ({ tipo: 'escribir', instruccion }));
const enteras = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => ENTERA);
const abrir = (objeto: string, tamano?: number): Instruccion => ({
  tipo: 'crear',
  variable: 'f',
  objeto,
  vinculo: 'unico',
  archivo: true,
  ...(tamano === undefined ? {} : { tamano }),
});

const historias: readonly { titulo: string; configuracion: Configuracion; acciones: readonly Accion[] }[] = [
  {
    titulo: 'El lector se equivoca de todas las maneras',
    configuracion: configurar(['cpp', 'rust'], 'a* u^ w~a r&a z^fin'),
    acciones: [
      ...enteras(4),
      PASA,
      ...escribir(
        '!y !a.sig a=a a*a a^c a.izq<-u b=u b~u b<-w b&w a.izq&a !w.izq -r } while* z*x { q*q } -a !r free:u !u',
      ),
      {
        tipo: 'escribir',
        instruccion: { tipo: 'crear', variable: 'b', objeto: 'b', vinculo: 'unico', tamano: 0 },
      },
      ...escribir('a*otra { t*'),
      AVANZAR,
      ...escribir('}'),
      ...enteras(3),
      AVANZAR,
    ],
  },
  {
    titulo: 'Los cuatro errores del compilador',
    configuracion: configurar(['rust', 'c'], 'a^ r&a { b^ r&b } !r r&a -a !r a^d r&a a^e !r'),
    acciones: enteras(16),
  },
  {
    titulo: 'Todo lo que puede fallar en C',
    configuracion: configurar(['c'], 'a* b=a free:a free:b'),
    acciones: enteras(5),
  },
  {
    titulo: 'Punteros que no llevan a nada',
    configuracion: configurar(TODOS, 'a* b* c=a a.der~b -a -a -b !c.der -c !c a*d a.izq=c'),
    acciones: enteras(13),
  },
  {
    titulo: 'Usar lo que se ha ido',
    configuracion: configurar(['cpp', 'c'], 'a* w~a w~a r&a s&r free:a -a !w !s', { juntos: false }),
    acciones: enteras(10),
  },
  {
    titulo: 'Falta memoria en todos',
    configuracion: configurar(TODOS, 'a* b* c*', { memoria: 8 }),
    acciones: enteras(3),
  },
  {
    titulo: 'Falta memoria en uno',
    configuracion: configurar(['java'], 'a* a.izq=a -a b* c* d*', { memoria: 8 }),
    acciones: enteras(6),
  },
  {
    titulo: 'Archivos que se cierran y archivos que no',
    configuracion: configurar(
      ['c', 'java', 'python', 'cpp'],
      [abrir('a', 1), ...leer('free:f'), abrir('b', 1), ...leer('-f gc')],
      {
        archivos: 2,
      },
    ),
    acciones: enteras(6),
  },
  {
    titulo: 'Dos ciclos y un recolector que pasa solo',
    configuracion: configurar(['java', 'python'], 'a* a.izq=a b* b.izq=b -a -b c* !c', { recolecciones: 2 }),
    acciones: [...enteras(5), PASA, ENTERA, PASA, PASA, ...enteras(3)],
  },
];

describe('lo que se lee en la mesa de las cuatro maneras', () => {
  it('está escrito como se revisó', async () => {
    const otras = historias.map(({ titulo, configuracion, acciones }) => ({
      titulo,
      partida: motor.iniciar(configuracion),
      acciones,
    }));
    await expect(loQueSeLee(mesa, otras)).toMatchFileSnapshot('./_pruebas/lo-que-se-lee.txt');
  });

  it('ningún programa preparado tiene una línea imposible', () => {
    for (const { configuracion, comparar } of mesa.escenarios) {
      for (const { clase, programa } of [
        configuracion,
        ...(comparar === undefined ? [] : [comparar.configuracion]),
      ]) {
        expect(primerImpedimento(clase, programa)).toBeNull();
      }
    }
  });
});

describe('cada línea en cada lenguaje', () => {
  const escribirEn = (
    lenguaje: Lenguaje,
    programa: string | readonly Instruccion[],
    resto: Partial<Configuracion> = {},
  ) => {
    const configuracion = configurar([lenguaje], programa, resto);
    return escribirPrograma(lenguaje, configuracion, configuracion.programa);
  };

  it('con dueños compartidos y punteros débiles', () => {
    const programa =
      '{ a* b=a w~a v~w a.izq=b a.der~b a.der~w b<-a r&b s&r r&s !b !w !r !b.izq !b.der -b.izq -b.der -w -b b*n gc free:s free:s.izq }';
    expect(
      TODOS.map((lenguaje) =>
        [lenguaje, ...escribirEn(lenguaje, programa).map((linea) => linea ?? '·')].join('\n'),
      ).join('\n\n'),
    ).toMatchSnapshot();
  });

  it('con dueños únicos', () => {
    const programa = 'a^ b^ a.izq<-b c<-a a^d !c !c.izq r&c -c.izq -c';
    expect(
      TODOS.map((lenguaje) =>
        [lenguaje, ...escribirEn(lenguaje, programa, { clase: UNICOS }).map((linea) => linea ?? '·')].join(
          '\n',
        ),
      ).join('\n\n'),
    ).toMatchSnapshot();
  });

  it('cómo se piden un tamaño, un archivo y un bloque de control aparte', () => {
    const grande: Instruccion = {
      tipo: 'crear',
      variable: 'g',
      objeto: 'g',
      vinculo: 'compartido',
      tamano: 9,
    };
    const programa = [abrir('a'), grande];
    expect(TODOS.map((lenguaje) => escribirEn(lenguaje, programa, { juntos: false }))).toMatchSnapshot();
  });

  it('en Python un bloque vacío no deja nada que borrar', () => {
    expect(escribirEn('python', '{ }')).toEqual([null, null]);
  });
});
