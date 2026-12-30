import { describe, expect, it } from 'vitest';
import { CAPAS_GENERABLES } from './evidencia.ts';
import type { ManifiestoDeRayosX } from './evidencia.ts';
import { compiladorDe, defectosDeRayosX, LENGUAJES_DE_RAYOSX, lenguajeDeRayosX } from './rayosx.ts';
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

  it('GCC solo compila para la máquina en la que está', () => {
    expect(
      defectos({ capas: [{ id: 'arm', genera: 'ensamblador', compilador: 'gcc', arquitectura: 'aarch64' }] }),
    ).toEqual([
      'la capa «arm» pide GCC para aarch64, y solo Clang sabe compilar para otra arquitectura: quita «compilador»',
    ]);
    expect(
      defectos({ capas: [{ id: 'x86', genera: 'ensamblador', compilador: 'gcc', arquitectura: 'x86-64' }] }),
    ).toEqual([]);
  });

  it('si no se dice quién compila, es GCC mientras pueda', () => {
    expect(compiladorDe({ id: 'a', genera: 'ensamblador' })).toBe('gcc');
    expect(compiladorDe({ id: 'a', genera: 'codigo-maquina', arquitectura: 'x86-64' })).toBe('gcc');
    expect(compiladorDe({ id: 'a', genera: 'ensamblador', compilador: 'clang' })).toBe('clang');
    expect(compiladorDe({ id: 'a', genera: 'ensamblador', arquitectura: 'riscv64' })).toBe('clang');
    expect(compiladorDe({ id: 'a', genera: 'llvm-ir' })).toBe('clang');
  });

  it('qué se escribe y con cuánta depuración no va en las opciones', () => {
    const conOpciones = (opciones: string): readonly string[] =>
      defectos({ capas: [{ id: 'o2', genera: 'ensamblador', opciones }] });
    expect(conOpciones('-O2 -g3 -S')).toEqual([
      'la capa «o2» pasa -g3 y -S, y eso lo decide la herramienta según la capa: quítalo de «opciones»',
    ]);
    expect(conOpciones('--target=riscv64-linux-gnu')).toHaveLength(1);
    expect(conOpciones('-emit-llvm -fsyntax-only -target arm -c -E -o x.o')).toHaveLength(1);
    // Las de rustc y las de javac.
    for (const una of ['--emit=asm', '-C debuginfo=2', '-Cdebuginfo=1', '-d clases', '-Xjcov']) {
      expect(conOpciones(una)).toHaveLength(1);
    }
    expect(conOpciones('-C opt-level=2 --crate-type=lib -C debug-assertions=no')).toEqual([]);
    expect(conOpciones('-std=gnu23  -O2 -fno-omit-frame-pointer -march=x86-64-v3 -Og')).toEqual([]);
  });

  it('no se compila para el procesador de quien genera', () => {
    const conOpciones = (opciones: string): readonly string[] =>
      defectos({ capas: [{ id: 'o2', genera: 'ensamblador', opciones }] });
    expect(conOpciones('-O2 -march=native -mtune=native')).toEqual([
      'la capa «o2» pasa -march=native y -mtune=native, que compila para el procesador de esta máquina, y quien copie la orden verá otra cosa: di cuál, como «-march=x86-64-v4»',
    ]);
    expect(conOpciones('-mcpu=native')).toHaveLength(1);
    expect(conOpciones('-march=x86-64-v4 -mtune=generic')).toEqual([]);
  });

  it('las fichas son del LLVM IR, y no de la depuración ni de una región', () => {
    const ir = { id: 'ir', genera: 'llvm-ir', fichas: ['tbaa'] } as const;
    expect(defectos({ capas: [ir] })).toEqual([]);
    expect(defectos({ capas: [{ ...ir, genera: 'ensamblador' }] })).toEqual([
      'la capa «ir» pide fichas, y solo las hay en el LLVM IR: quita «fichas»',
    ]);
    expect(defectos({ capas: [{ ...ir, fichas: ['tbaa', 'dbg'] }] })).toEqual([
      'la capa «ir» pide las fichas «dbg», que son las de la depuración, y con tus opciones no están: quítala de «fichas»',
    ]);
    expect(
      defectos({ capas: [ir], region: 'suma' }, { codigo: `// region: suma\n${codigo}// endregion\n` }),
    ).toEqual([
      'la capa «ir» pide fichas, que no salen de ninguna línea del código, y con «region» no se verían: quita una de las dos',
    ]);
  });

  it('el código no puede decir que sale de otras líneas', () => {
    const con = (directiva: string): readonly string[] =>
      defectos({}, { codigo: `int x;\n${directiva}\n${codigo}` });
    expect(con('#line 1 "otro.c"')).toEqual([
      'suma.c lleva una directiva #line (línea 2): con ella el compilador dice que el código sale de otras líneas, y los orígenes serían falsos. Quítala',
    ]);
    for (const directiva of ['  # line 7', '# 7 "otro.c"', '#7', '%:line 7']) {
      expect(con(directiva)).toHaveLength(1);
    }
    for (const otra of ['#define line 7', '#if 1\n#endif', '// #line 7', '#pragma line 7', '#linea']) {
      expect(con(otra)).toEqual([]);
    }
    expect(
      defectos(
        { archivo: 'suma.py', capas: [{ id: 'b', genera: 'bytecode-cpython' }] },
        { presentes: ['manifiesto.json', 'suma.py'], codigo: '# line 7\n# 3 veces\n' },
      ),
    ).toEqual([]);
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
        { archivo: 'suma.py', capas: [{ id: 'b', genera: 'bytecode-cpython', arquitectura: 'aarch64' }] },
        { presentes: ['manifiesto.json', 'suma.py'] },
      ),
    ).toEqual([
      'la capa «b» pide «bytecode-cpython», que no depende de la arquitectura: quita «arquitectura»',
    ]);
  });

  describe('en CUDA', () => {
    const enCuda = (...capas: ManifiestoDeRayosX['capas']): readonly string[] =>
      defectos({ archivo: 'k.cu', capas }, { presentes: ['manifiesto.json', 'k.cu'] });

    it('hay que decir para qué GPU, y tiene que ser una GPU', () => {
      expect(enCuda({ id: 'sass', genera: 'sass', arquitectura: 'sm_89' })).toEqual([]);
      expect(enCuda({ id: 'sass', genera: 'sass' })).toEqual([
        'la capa «sass» pide «sass», que cambia de una GPU a otra, y no dice para cuál: pon en «arquitectura» una como «sm_89»',
      ]);
      expect(enCuda({ id: 'ptx', genera: 'ptx', arquitectura: 'aarch64' })).toEqual([
        'la capa «ptx» pide «ptx», que cambia de una GPU a otra, y dice «aarch64»: pon en «arquitectura» una como «sm_89»',
      ]);
      expect(defectos({ capas: [{ id: 'o2', genera: 'ensamblador', arquitectura: 'sm_89' }] })).toEqual([
        'la capa «o2» pide «ensamblador» para sm_89, que es una GPU: elige x86-64, aarch64 o riscv64',
      ]);
    });

    it('la GPU, la salida y las líneas las pone la herramienta', () => {
      const opciones = '-std=c++20 -arch=sm_90 --fmad=false -lineinfo -ptx -G';
      expect(enCuda({ id: 'ptx', genera: 'ptx', arquitectura: 'sm_89', opciones })).toEqual([
        'la capa «ptx» pasa -arch=sm_90, -lineinfo, -ptx y -G, y eso lo decide la herramienta según la capa: quítalo de «opciones»',
      ]);
    });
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
