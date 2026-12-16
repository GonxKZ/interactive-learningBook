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
      cercanas: ['hito:ms-1959'],
    });
    expect(salidasDe(indice, AQUI, 'descendente')).toEqual({
      propias: ['lamina:lam-tlb'],
      cercanas: ['pieza:lam-cpu#tlb', 'rayosx:rx-mmap'],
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
    expect(salidasDe(indice, AQUI, 'descendente')).toEqual({ propias: [], cercanas: [] });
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

  it('un término compartido basta para poder seguir', () => {
    const indice = indexarConexiones(
      [],
      [
        desdeAqui('termino:tlb'),
        { desde: 'mito:8', hacia: 'termino:tlb', motivo: 'menciona' },
        { desde: 'ejemplo:tlb/saltos', hacia: 'termino:tlb', motivo: 'muestra' },
      ],
    );
    expect(seccionesSinSalida(indice, [{ id: AQUI, titulo: 'T', nivel: 2 }])).toEqual([]);
  });
});
