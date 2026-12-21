/** Bibliotecas al azar para las propiedades: originales, copias, temas y rutas que se cruzan. */
import { fc } from '@fast-check/vitest';
import { ACCESOS } from '#dominio/catalogo/recurso.ts';
import type { Nivel, Recurso, TipoDeRecurso } from '#dominio/catalogo/recurso.ts';
import type { IdCarpeta } from '#dominio/compartido/identificadores.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Biblioteca } from '../../libro/libro.ts';
import { hipergrafo, obra, ruta, tema } from './obras.ts';

const CARPETAS_DE_PRUEBA: readonly IdCarpeta[] = [
  '01_fundamentos_calculo_y_maquina',
  '07_c_y_cpp_estandares_y_modelo_de_objetos',
  '12_concurrencia_paralelismo_y_modelos_de_memoria',
  '17_gpu_cuda_y_computacion_heterogenea',
];
const TIPOS: readonly TipoDeRecurso[] = ['libro', 'articulo', 'especificacion', 'curso', 'comercial'];
const NIVELES: readonly Nivel[] = ['introductorio', 'intermedio', 'avanzado', 'consulta'];
const FAMILIAS = ['MIT', 'CC0 / Public Domain', 'Author-Authorized Free Distribution', 'Zlib', 'zlib', '—'];
const PALABRAS = ['Time', 'Clocks', 'Ámbito', 'Paxos', 'CUDA', 'C++', 'Napierała', 'Stenström', 'Memory'];

const datosDeObra = fc.record({
  carpeta: fc.constantFrom(...CARPETAS_DE_PRUEBA),
  tipo: fc.constantFrom(...TIPOS),
  nivel: fc.constantFrom(...NIVELES),
  acceso: fc.constantFrom(...ACCESOS),
  familiaDeLicencia: fc.constantFrom(...FAMILIAS),
  anioOriginal: fc.integer({ min: 1936, max: 2026 }),
  reedicion: fc.integer({ min: 0, max: 30 }),
  titulo: fc.array(fc.constantFrom(...PALABRAS), { minLength: 1, maxLength: 4 }).map((p) => p.join(' ')),
  autores: fc.array(fc.constantFrom('Leslie Lamport', 'Per Stenström', 'Ada Lovelace'), { maxLength: 3 }),
  requisitos: fc.array(fc.nat(99), { maxLength: 2 }),
});

/** Lista de identificadores, con repetidos y alguno que no existe. */
const referencias = (cuantos: number) =>
  fc.array(
    fc.oneof(
      { weight: 9, arbitrary: fc.nat(Math.max(0, cuantos - 1)).map((i) => `o${i}`) },
      { weight: 1, arbitrary: fc.constant('no-existe') },
    ),
    { maxLength: 12 },
  );

export const bibliotecaArbitraria: fc.Arbitrary<Pick<Biblioteca, 'recursos' | 'hipergrafo'>> = fc
  .array(datosDeObra, { maxLength: 90 })
  .chain((datos) =>
    fc.record({
      datos: fc.constant(datos),
      /** Para cada obra, de qué otra anterior es copia, si lo es. */
      copias: fc.array(
        fc.oneof({ weight: 4, arbitrary: fc.constant(null) }, { weight: 1, arbitrary: fc.nat(99) }),
        { minLength: datos.length, maxLength: datos.length },
      ),
      temas: fc.array(referencias(datos.length), { maxLength: 3 }),
      rutas: fc.array(referencias(datos.length), { maxLength: 3 }),
    }),
  )
  .map(({ datos, copias, temas, rutas }) => {
    const recursos: Recurso[] = datos.map((uno, indice) => {
      const de = copias[indice];
      return obra({
        id: `o${indice}`,
        carpeta: uno.carpeta,
        tipo: uno.tipo,
        nivel: uno.nivel,
        acceso: uno.acceso,
        familiaDeLicencia: uno.familiaDeLicencia,
        anioOriginal: uno.anioOriginal,
        anio: uno.anioOriginal + uno.reedicion,
        titulo: uno.titulo,
        autores: uno.autores,
        copiaDe: de === null || de === undefined || indice === 0 ? null : `o${de % indice}`,
        prerrequisitos: uno.requisitos.map((otro) => ({ clase: 'obra', id: `o${otro % datos.length}` })),
      });
    });
    const grafo: Hipergrafo = hipergrafo({
      hiperaristas: temas.map((ids, indice) => tema(`he-tema-${indice}`, { recursos: ids })),
      rutas: rutas.map((ids, indice) => ruta(`track-0${indice + 1}-ruta`, { recursos: ids })),
    });
    return { recursos: new Map(recursos.map((recurso) => [recurso.id, recurso])), hipergrafo: grafo };
  });
