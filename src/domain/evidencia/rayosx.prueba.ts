import { describe, expect, it } from 'vitest';
import { CAPAS_GENERABLES } from './evidencia.ts';
import type { ManifiestoDeRayosX } from './evidencia.ts';
import { defectosDeRayosX, LENGUAJES_DE_RAYOSX, lenguajeDeRayosX } from './rayosx.ts';
import type { CarpetaDeRayosX } from './rayosx.ts';

const codigo = 'int suma(int a, int b) {\n  return a + b;\n}\n';
const manifiesto: ManifiestoDeRayosX = {
  id: 'rx-suma',
  titulo: 'Una suma',
  archivo: 'suma.c',
  capas: [
    { id: 'arbol', genera: 'arbol-clang' },
    { id: 'o2', genera: 'ensamblador', opciones: '-O2' },
  ],
};

function defectos(
  enManifiesto: Partial<ManifiestoDeRayosX> = {},
  enCarpeta: Partial<Omit<CarpetaDeRayosX, 'manifiesto'>> = {},
): readonly string[] {
  return defectosDeRayosX({
    id: 'rx-suma',
    presentes: ['manifiesto.json', 'suma.c'],
    codigo,
    ...enCarpeta,
    manifiesto: { ...manifiesto, ...enManifiesto },
  });
}

describe('defectos de unos rayos X', () => {
  it('un manifiesto bien escrito no tiene ninguno, se haya generado o no', () => {
    expect(defectos()).toEqual([]);
    expect(defectos({}, { presentes: ['manifiesto.json', 'suma.c', 'capas.json'] })).toEqual([]);
  });

  it('el identificador es el nombre de la carpeta', () => {
    expect(defectos({}, { id: 'rx-resta' })).toEqual([
      'el manifiesto dice «rx-suma», pero la carpeta se llama «rx-resta»',
    ]);
  });

  it('y un nombre estable detrás de «rx-»', () => {
    expect(defectos({ id: 'rx-Suma' }, { id: 'rx-Suma' })).toEqual([
      '«rx-Suma» no vale como nombre: tiene que ser «rx-» y luego minúsculas, cifras y guiones, como «rx-suma-de-enteros»',
    ]);
  });

  it('el archivo tiene que estar', () => {
    expect(defectos({}, { presentes: ['manifiesto.json'], codigo: null })).toEqual([
      'falta «suma.c», el archivo que declara el manifiesto',
    ]);
  });

  it('y en un lenguaje que se sepa bajar', () => {
    expect(defectos({ archivo: 'suma.txt' }, { presentes: ['manifiesto.json', 'suma.txt'] })).toEqual([
      'no sé en qué lenguaje está «suma.txt»: usa .c, .cpp, .cc, .cxx, .cu, .rs, .java o .py',
    ]);
  });

  it('en la carpeta no sobra nada', () => {
    expect(defectos({}, { presentes: ['manifiesto.json', 'suma.c', 'a.out'] })).toEqual([
      'sobra «a.out»: en la carpeta de unos rayos X solo van manifiesto.json, suma.c y capas.json',
    ]);
  });

  it('cada capa tiene un nombre propio y estable', () => {
    expect(
      defectos({
        capas: [
          { id: 'o2', genera: 'ensamblador' },
          { id: 'o2', genera: 'codigo-maquina' },
          { id: 'fuente', genera: 'llvm-ir' },
          { id: 'Bytes', genera: 'codigo-maquina' },
        ],
      }),
    ).toEqual([
      'hay dos capas que se llaman «o2»',
      '«fuente» es la capa del propio código: llama de otra forma a la tuya',
      '«Bytes» no vale como nombre de capa: minúsculas, cifras y guiones',
    ]);
  });

  it('solo se pide lo que existe en ese lenguaje', () => {
    expect(defectos({ capas: [{ id: 'mir', genera: 'mir' }] })).toEqual([
      'la capa «mir» pide «mir», que no existe en C: se puede pedir arbol-clang, llvm-ir, ensamblador, codigo-maquina o disposicion',
    ]);
    expect(lenguajeDeRayosX('kernel.cu')?.capas).toEqual(['ptx', 'sass']);
    expect(lenguajeDeRayosX('Main.java')?.nombre).toBe('Java');
    expect(lenguajeDeRayosX('suma')).toBeNull();
  });

  it('todo lo que se puede generar existe en algún lenguaje', () => {
    const sinLenguaje = CAPAS_GENERABLES.filter(
      (capa) => !LENGUAJES_DE_RAYOSX.some(({ capas }) => capas.includes(capa)),
    );
    expect(sinLenguaje).toEqual([]);
  });

  it('el árbol, el LLVM IR y la disposición solo los da Clang', () => {
    expect(defectos({ capas: [{ id: 'arbol', genera: 'arbol-clang', compilador: 'gcc' }] })).toEqual([
      'la capa «arbol» pide «arbol-clang» a GCC, pero solo lo da Clang: quita «compilador»',
    ]);
    expect(defectos({ capas: [{ id: 'o2', genera: 'ensamblador', compilador: 'clang' }] })).toEqual([]);
  });

  it('el compilador solo se elige en C y C++', () => {
    expect(
      defectos(
        { archivo: 'suma.rs', capas: [{ id: 'asm', genera: 'ensamblador', compilador: 'clang' }] },
        { presentes: ['manifiesto.json', 'suma.rs'] },
      ),
    ).toEqual(['la capa «asm» elige compilador, pero en Rust solo hay uno: quita «compilador»']);
  });

  it('la arquitectura solo cuenta donde cambia algo', () => {
    expect(defectos({ capas: [{ id: 'o2', genera: 'ensamblador', arquitectura: 'riscv64' }] })).toEqual([]);
    expect(
      defectos(
        { archivo: 'k.cu', capas: [{ id: 'ptx', genera: 'ptx', arquitectura: 'aarch64' }] },
        { presentes: ['manifiesto.json', 'k.cu'] },
      ),
    ).toEqual(['la capa «ptx» pide «ptx», que no depende de la arquitectura: quita «arquitectura»']);
  });

  it('la región tiene que existir', () => {
    expect(defectos({ region: 'cuerpo' })).toEqual(['suma.c no marca ninguna región «cuerpo»']);
    expect(defectos({ region: 'cuerpo' }, { codigo: '// region: cuerpo\nint x;\n// endregion\n' })).toEqual(
      [],
    );
    expect(defectos({ region: 'cuerpo' }, { codigo: '// region: cuerpo\nint x;\n' })).toEqual([
      expect.stringMatching(/^las marcas de región de suma\.c están mal: /u),
    ]);
  });

  it('una nota señala una capa generada, o la del código', () => {
    expect(
      defectos({ notas: [{ capa: 'o3', contiene: 'lea', texto: 'Suma sin tocar las banderas.' }] }),
    ).toEqual(['la nota de «lea» señala la capa «o3», que no existe: tiene que ser una generada o «fuente»']);
    expect(defectos({ notas: [{ capa: 'o2', contiene: 'lea', de: 'a + b', texto: 'Suma.' }] })).toEqual([]);
  });

  it('los trozos de código de las notas aparecen una sola vez', () => {
    expect(defectos({ notas: [{ capa: 'o2', contiene: 'lea', de: 'a', texto: 'Suma.' }] })).toEqual([
      'la nota de «lea» en la capa «o2»: «a» aparece 3 veces en suma.c (líneas 1 y 2): alárgalo hasta que solo aparezca una',
    ]);
  });

  it('en la capa del código, lo que contiene la nota es el propio trozo', () => {
    expect(defectos({ notas: [{ capa: 'fuente', contiene: 'return a + b', texto: 'Aquí.' }] })).toEqual([]);
    expect(defectos({ notas: [{ capa: 'fuente', contiene: 'int', texto: 'Aquí.' }] })).toEqual([
      'la nota de «int» en la capa «fuente»: «int» aparece 3 veces en suma.c (línea 1): alárgalo hasta que solo aparezca una',
    ]);
  });

  it('una capa explicada cita su documento y señala trozos que existen', () => {
    const explicada = {
      id: 'norma',
      explica: 'semantica',
      variante: 'C23 · 6.5.7',
      categoria: 'norma',
      cita: { recurso: 'iso-c23', lugar: '§6.5.7' },
      lineas: [{ texto: 'Los dos operandos se convierten antes de sumar.', en: 'a * b' }],
    } as const;
    expect(defectos({ explicadas: [explicada] })).toEqual([
      'la capa «norma», línea 1: «a * b» no aparece en suma.c',
    ]);
    expect(defectos({ explicadas: [{ ...explicada, id: 'o2', lineas: [{ texto: 'Bien.' }] }] })).toEqual([
      'hay dos capas que se llaman «o2»',
    ]);
  });
});
