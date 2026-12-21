import { describe, expect, it } from 'vitest';
import { CLASES_DE_ELEMENTO, indexarConexiones } from './conexiones.ts';
import type { Conexion, Elemento } from './conexiones.ts';
import { salidasDe, seccionesSinSalida, sentidoDe } from './sentidos.ts';

const AQUI = 'tlb#el-recorrido-completo';
const desdeAqui = (hacia: Elemento, motivo: Conexion['motivo'] = 'menciona'): Conexion => ({
  desde: `seccion:${AQUI}`,
  hacia,
  motivo,
});

describe('sentidos de lectura', () => {
  it('la historia sube y la máquina baja', () => {
    const deCadaClase = (sentido: 'ascendente' | 'descendente' | null) =>
      CLASES_DE_ELEMENTO.filter((clase) => sentidoDe(`${clase}:x`) === sentido);
    expect(deCadaClase('ascendente')).toEqual(['mito', 'hito', 'recurso', 'hiperarista', 'ruta']);
    expect(deCadaClase('descendente')).toEqual([
      'lamina',
      'pieza',
      'laboratorio',
      'instrumento',
      'diseccion',
      'ecuacion',
      'secuencia',
      'rayosx',
      'ejemplo',
      'medicion',
    ]);
    expect(deCadaClase(null)).toEqual([
      'capitulo',
      'seccion',
      'termino',
      'prediccion',
      'ejercicio',
      'carpeta',
    ]);
  });

  it('desde un apartado se sigue por lo que enlaza y por lo que trata de los mismos términos', () => {
    const indice = indexarConexiones(
      [],
      [
        desdeAqui('termino:tlb', 'explica'),
        desdeAqui('termino:pagina'),
        desdeAqui('hito:ms-1962', 'narra'),
        desdeAqui('lamina:lam-tlb', 'muestra'),
        desdeAqui('lamina:lam-tlb', 'contiene'),
        { desde: 'lamina:lam-tlb', hacia: 'termino:tlb', motivo: 'muestra' },
        { desde: 'rayosx:rx-mmap', hacia: 'termino:pagina', motivo: 'muestra' },
        { desde: 'pieza:lam-cpu#tlb', hacia: 'termino:tlb', motivo: 'muestra' },
        { desde: 'pieza:lam-cpu#tlb', hacia: 'termino:pagina', motivo: 'menciona' },
        { desde: 'termino:pagina', hacia: 'hito:ms-1959', motivo: 'menciona' },
        { desde: 'lamina:lam-ajena', hacia: 'termino:hash', motivo: 'muestra' },
      ],
    );
    expect(salidasDe(indice, AQUI, 'ascendente')).toEqual({
      propias: ['hito:ms-1962'],
      delCapitulo: [],
      cercanas: ['hito:ms-1959'],
    });
    expect(salidasDe(indice, AQUI, 'descendente')).toEqual({
      propias: ['lamina:lam-tlb'],
      delCapitulo: [],
      cercanas: ['pieza:lam-cpu#tlb', 'rayosx:rx-mmap'],
    });
  });

  it('lo que enlaza el resto del capítulo va antes que lo de otros, y nada se repite', () => {
    const hermana = 'seccion:tlb#quien-la-invento';
    const indice = indexarConexiones(
      [],
      [
        desdeAqui('termino:tlb'),
        desdeAqui('lamina:lam-tlb', 'muestra'),
        { desde: 'capitulo:tlb', hacia: `seccion:${AQUI}`, motivo: 'contiene' },
        { desde: 'capitulo:tlb', hacia: hermana, motivo: 'contiene' },
        { desde: 'capitulo:tlb', hacia: 'mito:8', motivo: 'refuta' },
        { desde: 'mito:8', hacia: 'hito:ms-1975', motivo: 'menciona' },
        { desde: 'capitulo:cache', hacia: 'seccion:cache#vias', motivo: 'contiene' },
        { desde: hermana, hacia: 'hito:ms-1962', motivo: 'narra' },
        { desde: hermana, hacia: 'lamina:lam-tlb', motivo: 'muestra' },
        { desde: 'seccion:cache#vias', hacia: 'hito:ms-1968', motivo: 'narra' },
        { desde: 'hito:ms-1962', hacia: 'termino:tlb', motivo: 'menciona' },
        { desde: 'hito:ms-1968', hacia: 'termino:tlb', motivo: 'menciona' },
      ],
    );
    expect(salidasDe(indice, AQUI, 'ascendente')).toEqual({
      propias: [],
      delCapitulo: ['mito:8', 'hito:ms-1962'],
      cercanas: ['hito:ms-1968'],
    });
    expect(salidasDe(indice, AQUI, 'descendente')).toEqual({
      propias: ['lamina:lam-tlb'],
      delCapitulo: [],
      cercanas: [],
    });
  });

  it('solo acercan los términos: citar la misma obra no es tratar de lo mismo', () => {
    const indice = indexarConexiones(
      [],
      [
        desdeAqui('recurso:ostep', 'cita'),
        { desde: 'lamina:lam-planificador', hacia: 'recurso:ostep', motivo: 'cita' },
      ],
    );
    expect(salidasDe(indice, AQUI, 'descendente')).toEqual({ propias: [], delCapitulo: [], cercanas: [] });
  });

  it('avisa de cada apartado que no lleva a ninguna parte, y en qué sentido', () => {
    const otra = 'tlb#sin-nada';
    const indice = indexarConexiones(
      [],
      [
        desdeAqui('hito:ms-1962', 'narra'),
        { desde: `seccion:${otra}`, hacia: 'termino:tlb', motivo: 'menciona' },
      ],
    );
    const secciones = [
      { id: AQUI, titulo: 'El recorrido completo', nivel: 2 },
      { id: otra, titulo: 'Sin nada', nivel: 3 },
    ] as const;
    expect(seccionesSinSalida(indice, secciones)).toEqual([
      { seccion: AQUI, sentido: 'descendente' },
      { seccion: otra, sentido: 'ascendente' },
      { seccion: otra, sentido: 'descendente' },
    ]);
  });

  it('compartir una palabra corriente no basta para poder seguir', () => {
    const indice = indexarConexiones(
      [],
      [
        desdeAqui('termino:byte'),
        { desde: 'mito:8', hacia: 'termino:byte', motivo: 'menciona' },
        { desde: 'ejemplo:gpu/saltos', hacia: 'termino:byte', motivo: 'muestra' },
      ],
    );
    expect(salidasDe(indice, AQUI, 'ascendente').cercanas).toEqual(['mito:8']);
    expect(seccionesSinSalida(indice, [{ id: AQUI, titulo: 'T', nivel: 2 }])).toEqual([
      { seccion: AQUI, sentido: 'ascendente' },
      { seccion: AQUI, sentido: 'descendente' },
    ]);
  });

  it('un apartado sin enlaces propios sigue por los de su capítulo', () => {
    const indice = indexarConexiones(
      [],
      [
        { desde: 'capitulo:tlb', hacia: `seccion:${AQUI}`, motivo: 'contiene' },
        { desde: 'capitulo:tlb', hacia: 'seccion:tlb#otra', motivo: 'contiene' },
        { desde: 'seccion:tlb#otra', hacia: 'hito:ms-1962', motivo: 'narra' },
        { desde: 'seccion:tlb#otra', hacia: 'lamina:lam-tlb', motivo: 'muestra' },
      ],
    );
    expect(seccionesSinSalida(indice, [{ id: AQUI, titulo: 'T', nivel: 2 }])).toEqual([]);
  });

  it('los apartados de otro capítulo que este nombra no cuentan como suyos', () => {
    const indice = indexarConexiones(
      [],
      [
        { desde: 'capitulo:fork', hacia: 'seccion:fork#copia', motivo: 'contiene' },
        { desde: 'capitulo:fork', hacia: 'seccion:paginas#tabla', motivo: 'requiere' },
        { desde: 'capitulo:fork', hacia: 'seccion:fork-dos#tabla', motivo: 'requiere' },
        { desde: 'capitulo:paginas', hacia: 'seccion:paginas#tabla', motivo: 'contiene' },
        { desde: 'seccion:paginas#tabla', hacia: 'hito:ms-1962-atlas', motivo: 'narra' },
        { desde: 'seccion:paginas#tabla', hacia: 'lamina:lam-tabla-de-paginas', motivo: 'muestra' },
        { desde: 'seccion:fork-dos#tabla', hacia: 'lamina:lam-fork-dos', motivo: 'muestra' },
      ],
    );
    expect(
      seccionesSinSalida(indice, [{ id: 'fork#copia', titulo: 'Copia en escritura', nivel: 2 }]),
    ).toEqual([
      { seccion: 'fork#copia', sentido: 'ascendente' },
      { seccion: 'fork#copia', sentido: 'descendente' },
    ]);
    expect(salidasDe(indice, 'fork#copia', 'descendente').delCapitulo).toEqual([]);
  });
});
