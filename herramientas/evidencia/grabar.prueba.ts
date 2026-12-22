/**
 * Grabaciones de verdad, con GDB y dentro del aislamiento. En la integración continua no hay ni una cosa ni
 * la otra y se saltan: allí se comprueba lo grabado, no se graba.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datosDeInstante } from '#dominio/evidencia/ejecucion.ts';
import type { ConfiguracionDeEjecucion, DatoEnMemoria, Ejecucion } from '#dominio/evidencia/evidencia.ts';
import { leerEjecucion } from '#infra/evidencia/ejecuciones.ts';
import { prepararEntorno } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';
import { grabarEjecucion, prepararRegistro } from './grabar.ts';
import type { Desenlace } from './reparto.ts';

const hay = (programa: string, ...argumentos: string[]): boolean =>
  spawnSync(programa, argumentos, { stdio: 'ignore' }).status === 0;
const disponible =
  hay('bwrap', '--version') &&
  hay('systemd-run', '--user', '--scope', '--quiet', 'true') &&
  hay('gdb', '--version') &&
  hay('g++', '--version');

/** Grabar cuesta un par de segundos, y varias veces más si la máquina está ocupada. */
const PACIENCIA = 120_000;

describe.skipIf(!disponible)('grabar una ejecución', () => {
  let entorno: Entorno;
  let registro = '';
  let raiz = '';

  const grabar = async (
    nombre: string,
    archivo: string,
    codigo: string,
    cambios: Partial<ConfiguracionDeEjecucion> = {},
  ): Promise<Desenlace> => {
    const carpeta = join(raiz, 'ejemplos/prueba', nombre);
    await mkdir(carpeta, { recursive: true });
    await writeFile(join(carpeta, archivo), codigo);
    const cpp = archivo.endsWith('.cpp');
    const manifiesto = {
      id: `prueba/${nombre}`,
      titulo: nombre,
      archivos: [archivo],
      pasos: [{ id: 'nada', titulo: 'Nada', orden: 'true', espera: { clase: 'exito' } }],
      determinista: true,
      ejecucion: {
        lenguaje: cpp ? 'cpp' : 'c',
        preparar: `${cpp ? 'g++ -std=c++23' : 'gcc -std=c23'} -g -O0 ${archivo} -o prueba`,
        programa: './prueba',
        ...cambios,
      },
    };
    await writeFile(join(carpeta, 'manifiesto.json'), JSON.stringify(manifiesto));
    return grabarEjecucion({ entorno, registro }, raiz, `prueba/${nombre}`, false);
  };
  const leer = async (nombre: string): Promise<Ejecucion> => {
    const lectura = await leerEjecucion(raiz, `prueba/${nombre}`);
    if (!lectura.bien || lectura.carpeta.ejecucion.estado !== 'leido') throw new Error('no se ha grabado');
    return lectura.carpeta.ejecucion.valor;
  };
  const lineas = ({ instantes }: Ejecucion): readonly (number | null)[] =>
    instantes.map(({ hilos }) => hilos[0].linea);
  /** Un dato en el primer instante en el que el programa está en una línea. */
  const enLaLinea = ({ instantes }: Ejecucion, linea: number, id: string): DatoEnMemoria | undefined => {
    const instante = instantes.find(({ hilos }) => hilos[0].linea === linea);
    return instante && [...datosDeInstante(instante)].find((dato) => dato.id === id);
  };

  beforeAll(async () => {
    entorno = await prepararEntorno();
    registro = await prepararRegistro();
    raiz = await mkdtemp(join(tmpdir(), 'estratos-grabar-'));
  }, PACIENCIA);

  afterAll(async () => {
    await rm(raiz, { recursive: true, force: true });
    await rm(dirname(registro), { recursive: true, force: true });
    await rm(entorno.etc, { recursive: true, force: true });
  });

  it(
    'un programa en C: qué línea va a ejecutar, qué hay en su memoria y qué ha escrito',
    async () => {
      const codigo = [
        '#include <stdio.h>',
        '#include <stdlib.h>',
        'int main(void) {',
        '    int *p = malloc(2 * sizeof *p);',
        '    p[0] = 7;',
        '    printf("%d\\n", p[0]);',
        '    free(p);',
        '    return 3;',
        '}',
      ].join('\n');
      expect(await grabar('monton', 'monton.c', codigo)).toEqual({
        clase: 'guardado',
        cambios: true,
        detalle: '6 instantes',
      });
      const grabada = await leer('monton');
      expect(lineas(grabada)).toEqual([4, 5, 6, 7, 8, 9]);
      expect(grabada.desenlace).toEqual({ clase: 'termina', codigo: 3 });
      expect(grabada.instantes.map(({ salida }) => salida)).toEqual(['', '', '', '7\n', '7\n', '7\n']);
      expect(grabada.herramientas['gdb']).toContain('GNU gdb');

      // Antes de su línea, el puntero no tiene valor. Después apunta a un bloque en el que nadie ha escrito.
      expect(enLaLinea(grabada, 4, 'marco-1/p:4')).toMatchObject({ estado: 'sin-inicializar', valor: '' });
      expect(enLaLinea(grabada, 5, 'marco-1/p:4')).toMatchObject({ apuntaA: 'bloque-1/0[0]' });
      expect(enLaLinea(grabada, 5, 'bloque-1/0[0]')).toMatchObject({ estado: 'sin-inicializar' });
      expect(enLaLinea(grabada, 6, 'bloque-1/0[0]')).toMatchObject({ estado: 'vivo', valor: '7' });
      expect(enLaLinea(grabada, 6, 'bloque-1/0[1]')).toMatchObject({ estado: 'sin-inicializar' });
      expect(grabada.instantes.map(({ dinamica }) => dinamica[0]?.estado)).toEqual([
        undefined,
        'reservado',
        'reservado',
        'reservado',
        'liberado',
        'liberado',
      ]);

      // Lo que ya está grabado y sigue valiendo no se graba otra vez.
      expect(await grabar('monton', 'monton.c', codigo)).toEqual({ clase: 'al-dia' });
      const guardado = await readFile(join(raiz, 'ejemplos/prueba/monton/ejecucion.json'), 'utf8');
      expect(guardado).not.toMatch(/0x[0-9a-f]{6}/u);
      expect(guardado).not.toContain('/tmp/');
    },
    PACIENCIA,
  );

  it(
    'en C++, un objeto se construye, se mueve y se destruye',
    async () => {
      const codigo = [
        '#include <memory>',
        '#include <utility>',
        'struct Nota {',
        '    int altura = 5;',
        '    ~Nota() {}',
        '};',
        'int main() {',
        '    auto una = std::make_unique<Nota>();',
        '    auto otra = std::move(una);',
        '    otra.reset();',
        '    return 0;',
        '}',
      ].join('\n');
      // La línea 7 monta el marco de main, y en la 3 está el constructor que escribe el compilador.
      expect(await grabar('mover', 'mover.cpp', codigo)).toMatchObject({ clase: 'guardado' });
      const grabada = await leer('mover');
      expect(lineas(grabada)).toEqual([7, 8, 3, 9, 10, 5, 11, 12]);
      expect(enLaLinea(grabada, 9, 'marco-1/una:8')).toMatchObject({ estado: 'vivo', apuntaA: 'bloque-1' });
      expect(enLaLinea(grabada, 10, 'marco-1/una:8')).toMatchObject({ estado: 'movido', valor: 'NULL' });
      expect(enLaLinea(grabada, 10, 'marco-1/otra:9')).toMatchObject({ estado: 'vivo', apuntaA: 'bloque-1' });
      expect(enLaLinea(grabada, 10, 'bloque-1/0.altura')).toMatchObject({ valor: '5' });
      expect(grabada.instantes.at(-1)?.dinamica).toMatchObject([{ id: 'bloque-1', estado: 'liberado' }]);
    },
    PACIENCIA,
  );

  it(
    'dos hilos que se quitan los cerrojos el uno al otro se bloquean, y se ve quién tiene cuál',
    async () => {
      const codigo = [
        '#include <pthread.h>',
        'static pthread_mutex_t uno = PTHREAD_MUTEX_INITIALIZER;',
        'static pthread_mutex_t dos = PTHREAD_MUTEX_INITIALIZER;',
        'static void *al_reves(void *nada) {',
        '    pthread_mutex_lock(&dos);',
        '    pthread_mutex_lock(&uno);',
        '    return nada;',
        '}',
        'int main(void) {',
        '    pthread_t hilo;',
        '    pthread_create(&hilo, nullptr, al_reves, nullptr);',
        '    pthread_mutex_lock(&uno);',
        '    pthread_mutex_lock(&dos);',
        '    pthread_join(hilo, nullptr);',
        '}',
      ].join('\n');
      expect(await grabar('abrazo', 'abrazo.c', codigo)).toMatchObject({ clase: 'guardado' });
      const { desenlace, instantes } = await leer('abrazo');
      expect(desenlace).toEqual({ clase: 'se-bloquea' });
      const ultimo = instantes.at(-1);
      expect(ultimo?.hilos.map(({ linea }) => linea)).toEqual([null, null]);
      expect(ultimo?.regiones[0]?.datos.map(({ nombre, valor }) => [nombre, valor])).toEqual([
        ['uno', 'lo tiene principal'],
        ['dos', 'lo tiene hilo 2'],
      ]);
    },
    PACIENCIA,
  );

  it.each([
    [
      'no-compila',
      'int main(void) { return x; }',
      {},
      /^la orden de «preparar» ha fallado \(gcc .*\): .*‘x’ undeclared/su,
    ],
    [
      'sin-depurar',
      'int main(void) { return 0; }',
      { preparar: 'gcc -O0 azar.c -o prueba' },
      /comprueba que se compila con -g/u,
    ],
    [
      'azar',
      '#include <stdio.h>\nint main(void) {\n    int x;\n    int y = x + 1;\n    printf("%d\\n", y);\n}\n',
      {},
      /dice que el ejemplo es determinista, pero en el instante 2 \(azar\.c, línea 5\), «marco-1\/y:4»/u,
    ],
    [
      'largo',
      'int main(void) {\n    int n = 0;\n    while (n < 1000)\n        n++;\n}\n',
      {},
      /pasa de 500 instantes.*mira solo una parte con «funciones» o «region»/u,
    ],
  ])(
    '%s: no guarda nada y dice por qué',
    async (nombre, codigo, cambios, motivo) => {
      const desenlace = await grabar(nombre, 'azar.c', codigo, cambios);
      expect(desenlace).toMatchObject({ clase: 'fallo', errores: [expect.stringMatching(motivo)] });
      await expect(readFile(join(raiz, 'ejemplos/prueba', nombre, 'ejecucion.json'))).rejects.toThrow(
        'ENOENT',
      );
    },
    PACIENCIA,
  );

  describe.skipIf(!hay('rustc', '--version'))('en Rust', () => {
    const enRust: Partial<ConfiguracionDeEjecucion> = {
      lenguaje: 'rust',
      preparar: 'rustc --edition 2024 -g prueba.rs',
    };

    it(
      'lo que se mueve deja de valer, y el bloque cambia de dueño',
      async () => {
        const codigo = [
          'fn main() {',
          '    let saludo = String::from("hola");',
          '    let otro = saludo;',
          '    let vista = &otro;',
          '    println!("{vista}");',
          '    drop(otro);',
          '    println!("fin");',
          '}',
        ].join('\n');
        expect(await grabar('duenos', 'prueba.rs', codigo, enRust)).toMatchObject({ clase: 'guardado' });
        const grabada = await leer('duenos');
        expect(lineas(grabada)).toEqual([2, 3, 4, 5, 6, 7, 8]);
        expect(enLaLinea(grabada, 3, 'marco-1/saludo:2')).toMatchObject({ estado: 'vivo', tipo: 'String' });
        expect(enLaLinea(grabada, 3, 'marco-1/saludo:2.ptr')).toMatchObject({ apuntaA: 'bloque-1' });
        expect(enLaLinea(grabada, 4, 'marco-1/saludo:2')).toMatchObject({ estado: 'movido', partes: [] });
        expect(enLaLinea(grabada, 4, 'marco-1/otro:3.ptr')).toMatchObject({ apuntaA: 'bloque-1' });
        expect(enLaLinea(grabada, 5, 'marco-1/vista:4')).toMatchObject({
          tipo: '&String',
          apuntaA: 'marco-1/otro:3',
        });
        expect(enLaLinea(grabada, 7, 'marco-1/otro:3')).toMatchObject({ estado: 'movido' });
        expect(grabada.instantes.at(-1)?.dinamica).toMatchObject([{ id: 'bloque-1', estado: 'liberado' }]);
      },
      PACIENCIA,
    );

    it(
      'un Vec enseña los elementos que tiene y no los que le caben, y un enum su variante',
      async () => {
        const codigo = [
          'enum Turno {',
          '    Libre,',
          '    De(i32),',
          '}',
          'fn main() {',
          '    let mut notas = Vec::with_capacity(3);',
          '    notas.push(7);',
          '    let turno = Turno::De(4);',
          '    let nadie = Turno::Libre;',
          '    if let (Turno::De(n), Turno::Libre) = (&turno, &nadie) {',
          '        println!("{} {n}", notas[0]);',
          '    }',
          '}',
        ].join('\n');
        expect(await grabar('elementos', 'prueba.rs', codigo, enRust)).toMatchObject({ clase: 'guardado' });
        const grabada = await leer('elementos');
        expect(enLaLinea(grabada, 8, 'marco-1/notas:6.len')).toMatchObject({ valor: '1' });
        expect(enLaLinea(grabada, 8, 'bloque-1/0[0]')).toMatchObject({ valor: '7', estado: 'vivo' });
        expect(enLaLinea(grabada, 8, 'bloque-1/0[1]')).toMatchObject({
          valor: '',
          estado: 'sin-inicializar',
        });
        expect(enLaLinea(grabada, 10, 'marco-1/turno:8')).toMatchObject({ valor: 'Turno::De' });
        expect(enLaLinea(grabada, 10, 'marco-1/turno:8.0')).toMatchObject({ valor: '4' });
        expect(enLaLinea(grabada, 10, 'marco-1/nadie:9')).toMatchObject({
          valor: 'Turno::Libre',
          partes: [],
        });
      },
      PACIENCIA,
    );
  });

  it(
    'si el autor dice cuántos instantes quiere, se corta ahí y lo cuenta',
    async () => {
      const codigo = 'int main(void) {\n    for (int i = 0;; i++) {\n    }\n}\n';
      expect(await grabar('sin-fin', 'azar.c', codigo, { instantes: 4 })).toMatchObject({
        clase: 'guardado',
      });
      const { instantes, desenlace } = await leer('sin-fin');
      expect(instantes).toHaveLength(4);
      expect(desenlace).toEqual({ clase: 'se-corta' });
    },
    PACIENCIA,
  );
});
