/**
 * Grabaciones de verdad, con GDB y dentro del aislamiento. En la integración continua no hay ni una cosa ni
 * la otra y se saltan: allí se comprueba lo grabado, no se graba.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datosDeInstante } from '#dominio/evidencia/ejecucion.ts';
import type { ConfiguracionDeEjecucion, DatoEnMemoria, Ejecucion } from '#dominio/evidencia/evidencia.ts';
import { leerEjecucion } from '#infra/evidencia/ejecuciones.ts';
import { prepararEntorno } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';
import { grabarEjecucion, prepararRegistros } from './grabar.ts';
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

function comoSeLanza(archivo: string): ConfiguracionDeEjecucion {
  const [nombre = '', extension = ''] = archivo.split('.');
  switch (extension) {
    case 'py':
      return { lenguaje: 'python', programa: `python3 ${archivo}` };
    case 'java':
      return { lenguaje: 'java', preparar: `javac -g ${archivo}`, programa: `java ${nombre}` };
    case 'cpp':
      return {
        lenguaje: 'cpp',
        preparar: `g++ -std=c++23 -g -O0 ${archivo} -o prueba`,
        programa: './prueba',
      };
    default:
      return { lenguaje: 'c', preparar: `gcc -std=c23 -g -O0 ${archivo} -o prueba`, programa: './prueba' };
  }
}

describe.skipIf(!disponible)('grabar una ejecución', () => {
  let entorno: Entorno;
  let registros = '';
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
    const manifiesto = {
      id: `prueba/${nombre}`,
      titulo: nombre,
      archivos: [archivo],
      pasos: [{ id: 'nada', titulo: 'Nada', orden: 'true', espera: { clase: 'exito' } }],
      determinista: true,
      ejecucion: { ...comoSeLanza(archivo), ...cambios },
    };
    await writeFile(join(carpeta, 'manifiesto.json'), JSON.stringify(manifiesto));
    return grabarEjecucion({ entorno, registros }, raiz, `prueba/${nombre}`, false);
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
    registros = await prepararRegistros();
    raiz = await mkdtemp(join(tmpdir(), 'estratos-grabar-'));
  }, PACIENCIA);

  afterAll(async () => {
    await rm(raiz, { recursive: true, force: true });
    await rm(registros, { recursive: true, force: true });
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
    'en un bucle escrito en una línea, lo que se declara dentro no tiene valor hasta que se le da',
    async () => {
      const codigo = [
        'int main(void) {',
        '    int suma = 0;',
        '    for (int i = 1; i < 3; i++) { int doble = i * 2; suma += doble; }',
        '    return suma;',
        '}',
      ].join('\n');
      expect(await grabar('una-linea', 'una.c', codigo)).toMatchObject({ clase: 'guardado' });
      const grabada = await leer('una-linea');
      const enElBucle = grabada.instantes
        .filter(({ hilos }) => hilos[0].linea === 3)
        .map(({ hilos }) => hilos[0].pila[0]?.datos.map(({ nombre, valor }) => `${nombre} ${valor}`.trim()));
      expect(enElBucle).toEqual([
        ['suma 0', 'i'],
        ['suma 0', 'doble', 'i 1'],
        ['suma 2', 'doble', 'i 2'],
      ]);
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

    it(
      'un movimiento solo cuenta si el programa pasa por él, y volver a llenar un campo lo deshace',
      async () => {
        const codigo = [
          'struct Par {',
          '    nombre: String,',
          '    apodo: String,',
          '}',
          'fn gasta(texto: String) -> usize {',
          '    texto.len()',
          '}',
          'fn main() {',
          '    let uno = String::from("uno");',
          '    let dos = String::from("dos");',
          '    let cual = std::env::args().count() == 1;',
          '    let elegido = if cual { uno } else { dos };',
          '    let tres = String::from("tres");',
          '    let largo = cual || gasta(tres) > 9;',
          '    let mut par = Par { nombre: elegido, apodo: String::from("ani") };',
          '    let sacado = par.nombre;',
          '    par.nombre = String::from("eva");',
          '    println!("{largo} {sacado} {} {}", par.nombre, par.apodo);',
          '}',
        ].join('\n');
        expect(await grabar('ramas', 'prueba.rs', codigo, enRust)).toMatchObject({ clase: 'guardado' });
        const grabada = await leer('ramas');
        const estado = (linea: number, id: string) => enLaLinea(grabada, linea, `marco-1/${id}`)?.estado;
        expect([estado(13, 'uno:9'), estado(13, 'dos:10')]).toEqual(['movido', 'vivo']);
        expect(estado(15, 'tres:13')).toBe('vivo');
        expect([estado(16, 'par:15'), estado(16, 'par:15.nombre')]).toEqual(['vivo', 'vivo']);
        expect([estado(17, 'par:15.nombre'), estado(17, 'par:15.apodo')]).toEqual(['movido', 'vivo']);
        expect(enLaLinea(grabada, 18, 'marco-1/par:15.nombre')).toMatchObject({
          estado: 'vivo',
          valor: '"eva"',
        });
      },
      PACIENCIA,
    );

    it(
      'un `for` consume su Vec elemento a elemento, y de una Box se puede sacar una parte',
      async () => {
        const codigo = [
          'struct Nodo {',
          '    texto: String,',
          '    sigue: Option<Box<Nodo>>,',
          '}',
          'fn main() {',
          '    let nombres = vec![String::from("uno"), String::from("dos")];',
          '    let mut largo = 0;',
          '    for nombre in nombres {',
          '        largo += nombre.len();',
          '    }',
          '    let cola = Box::new(Nodo { texto: String::from("fin"), sigue: None });',
          '    let caja = Box::new(Nodo { texto: String::from("principio"), sigue: Some(cola) });',
          '    let resto = caja.sigue;',
          '    let quedan = resto.is_some();',
          '    println!("{largo} {quedan} {}", caja.texto);',
          '}',
        ].join('\n');
        expect(await grabar('consumidos', 'prueba.rs', codigo, enRust)).toMatchObject({ clase: 'guardado' });
        const grabada = await leer('consumidos');
        expect(enLaLinea(grabada, 9, 'marco-1/nombres:6')).toMatchObject({ estado: 'movido', partes: [] });
        const enElBucle = grabada.instantes
          .filter(({ hilos }) => hilos[0].linea === 9)
          .map((instante) =>
            [...datosDeInstante(instante)]
              .filter(({ id }) => /^bloque-\d+\/0\[\d\]$/u.test(id))
              .map(({ estado }) => estado),
          );
        expect(enElBucle).toEqual([
          ['movido', 'vivo'],
          ['movido', 'movido'],
        ]);
        // El nodo sigue en su bloque, sin lo que se le ha sacado: solo un dueño para el siguiente.
        const alMirar = grabada.instantes.find(({ hilos }) => hilos[0].linea === 14);
        const datos = [...datosDeInstante(alMirar ?? grabada.instantes[0])];
        const caja = datos.find(({ id }) => id === 'marco-1/caja:12')?.apuntaA;
        expect(datos.find(({ id }) => id === `${String(caja)}/0.texto`)).toMatchObject({ estado: 'vivo' });
        expect(datos.find(({ id }) => id === `${String(caja)}/0.sigue`)).toMatchObject({
          estado: 'movido',
          partes: [],
        });
        const cola = datos.find(({ id }) => id === 'marco-1/resto:13.0')?.apuntaA;
        expect(datos.filter(({ apuntaA }) => apuntaA === cola)).toHaveLength(1);
      },
      PACIENCIA,
    );

    it(
      'los textos se leen aunque el programa use un `char`, y nada sale antes de tener valor',
      async () => {
        const codigo = [
          'fn main() {',
          '    let saludo = String::from("hola, mundo");',
          "    let letra = 'a';",
          '    let decimal = 0.1f32;',
          '    let r;',
          '    {',
          '        let dentro = 5;',
          '        r = dentro;',
          '    }',
          '    println!("{saludo} {letra} {decimal} {r}");',
          '}',
        ].join('\n');
        expect(await grabar('letras', 'prueba.rs', codigo, enRust)).toMatchObject({ clase: 'guardado' });
        const grabada = await leer('letras');
        expect(lineas(grabada)).toEqual([2, 3, 4, 7, 8, 10, 11]);
        expect(enLaLinea(grabada, 3, 'bloque-1/0')).toMatchObject({
          tipo: '[u8; 11]',
          valor: '"hola, mundo"',
        });
        expect(enLaLinea(grabada, 8, 'marco-1/r:5')).toMatchObject({ estado: 'sin-inicializar', valor: '' });
        expect(enLaLinea(grabada, 8, 'marco-1/letra:3')).toMatchObject({ tipo: 'char', valor: "'a'" });
        expect(enLaLinea(grabada, 8, 'marco-1/decimal:4')).toMatchObject({ tipo: 'f32', valor: '0.1' });
        expect(enLaLinea(grabada, 10, 'marco-1/r:5')).toMatchObject({ estado: 'vivo', valor: '5' });
      },
      PACIENCIA,
    );

    it(
      'un cierre enseña su parámetro y lo que ha capturado, y `self` tiene el tipo que se ha escrito',
      async () => {
        const codigo = [
          'struct Punto {',
          '    x: i32,',
          '}',
          'impl Drop for Punto {',
          '    fn drop(&mut self) {',
          '        println!("cae {}", self.x);',
          '    }',
          '}',
          'fn main() {',
          '    let otra = Box::new(5);',
          '    let punto = Punto { x: 7 };',
          '    let vista = &punto;',
          '    let suma = |n: i32| n + *otra + vista.x;',
          '    println!("{}", suma(1));',
          '}',
        ].join('\n');
        expect(await grabar('cierres', 'prueba.rs', codigo, enRust)).toMatchObject({ clase: 'guardado' });
        const grabada = await leer('cierres');
        const enElCierre = grabada.instantes.find(({ hilos }) => hilos[0].pila.length === 2);
        const cierre = enElCierre?.hilos[0].pila.find(({ funcion }) => funcion === 'cierre de main');
        expect(cierre?.datos.map(({ nombre, tipo, valor, estado }) => [nombre, tipo, valor, estado])).toEqual(
          [
            ['n', 'i32', '1', 'vivo'],
            ['*otra', 'i32', '5', 'vivo'],
            ['*vista', 'Punto', '', 'vivo'],
          ],
        );
        // Lo capturado está donde lo dejó `main`, y no en el marco del cierre.
        expect(cierre?.datos.map(({ desplazamiento }) => desplazamiento === null)).toEqual([
          false,
          true,
          true,
        ]);
        expect(cierre?.datos.at(-1)?.partes).toMatchObject([
          { nombre: 'x', valor: '7', desplazamiento: null },
        ]);
        const alCaer = grabada.instantes.find(({ hilos }) => hilos[0].linea === 6);
        expect(alCaer?.hilos[0].pila.at(-1)?.datos).toMatchObject([{ nombre: 'self', tipo: '&mut Punto' }]);
      },
      PACIENCIA,
    );
  });

  /** De cada bloque, si sigue vivo. */
  const vidas = ({ dinamica }: Ejecucion['instantes'][number]): readonly boolean[] =>
    dinamica.map(({ estado }) => estado === 'reservado');

  describe.skipIf(!hay('python3', '-c', 'import sys; assert sys.version_info >= (3, 13)'))(
    'en Python',
    () => {
      it(
        'dos nombres llevan al mismo objeto, y el objeto desaparece con el último',
        async () => {
          const codigo = [
            'a = [1]',
            'b = a',
            'b.append("dos")',
            'print(a)',
            'a = None',
            'b = (3, 4)',
            'print("fin")',
          ].join('\n');
          expect(await grabar('nombres', 'nombres.py', codigo)).toMatchObject({ clase: 'guardado' });
          const grabada = await leer('nombres');
          expect(lineas(grabada)).toEqual([1, 2, 3, 4, 5, 6, 7, null]);
          expect(grabada.desenlace).toEqual({ clase: 'termina', codigo: 0 });
          expect(grabada.herramientas['python3']).toContain('Python 3.');
          expect(grabada.herramientas).not.toHaveProperty('gdb');
          for (const nombre of ['a:1', 'b:2']) {
            expect(enLaLinea(grabada, 4, `marco-1/${nombre}`)).toMatchObject({
              tipo: 'list',
              apuntaA: 'bloque-1',
              desplazamiento: null,
              bytes: null,
              representacion: null,
            });
          }
          expect(enLaLinea(grabada, 4, 'bloque-1/0[0]')).toMatchObject({ tipo: 'int', valor: '1' });
          expect(enLaLinea(grabada, 4, 'bloque-1/0[1]')).toMatchObject({ tipo: 'str', valor: "'dos'" });
          expect(grabada.instantes.map(vidas)).toEqual([
            [],
            [true],
            [true],
            [true],
            [true],
            [true],
            [false, true],
            [false, true],
          ]);
        },
        PACIENCIA,
      );

      it(
        'el valor por omisión que se comparte, lo que recuerda una función y un generador que se para y sigue',
        async () => {
          const codigo = [
            'def apuntar(dato, donde=[]):',
            '    donde.append(dato)',
            '    return donde',
            'def contar():',
            '    n = 0',
            '    def mas():',
            '        nonlocal n',
            '        n += 1',
            '        return n',
            '    return mas',
            'def de_dos():',
            '    yield 1',
            '    yield 2',
            'apuntar("uno")',
            'apuntar("dos")',
            'mas = contar()',
            'mas()',
            'for v in de_dos():',
            '    print(v)',
          ].join('\n');
          expect(await grabar('funciones', 'funciones.py', codigo)).toMatchObject({ clase: 'guardado' });
          const grabada = await leer('funciones');
          const alAcabar = [...datosDeInstante(grabada.instantes.at(-1) ?? grabada.instantes[0])];
          const de = (id: string) => alAcabar.find((dato) => dato.id === id);
          const apuntar = de('marco-1/apuntar:1')?.apuntaA;
          const donde = de(`${String(apuntar)}/0.donde`)?.apuntaA;
          expect(de(`${String(donde)}/0[1]`)).toMatchObject({ valor: "'dos'" });
          expect(de(`${String(de('marco-1/mas:16')?.apuntaA)}/0.n`)).toMatchObject({ valor: '1' });
          // Las dos veces que avanza el generador es la misma llamada, con el mismo marco.
          const deDos = grabada.instantes.flatMap(({ hilos }) =>
            hilos[0].pila.filter(({ funcion }) => funcion === 'de_dos').map(({ id }) => id),
          );
          expect(deDos).toHaveLength(2);
          expect(new Set(deDos).size).toBe(1);
          expect(
            grabada.instantes.find(({ devuelto }) => devuelto?.valor === '1')?.devuelto?.apuntaA,
          ).toBeNull();
        },
        PACIENCIA,
      );

      it(
        'en una comprensión de un módulo o de una clase, las demás variables siguen a la vista',
        async () => {
          const codigo = [
            'class Tabla:',
            '    base = 2',
            '    filas = [n for n in range(2)]',
            'n = 7',
            'medir = len',
            'dobles = [n * 2 for n in range(2)]',
            'print(n, dobles)',
          ].join('\n');
          expect(await grabar('comprension', 'comprension.py', codigo)).toMatchObject({ clase: 'guardado' });
          const { instantes } = await leer('comprension');
          const variables = (linea: number): readonly (readonly string[])[] =>
            instantes
              .filter(({ hilos }) => hilos[0].linea === linea)
              .map(
                ({ hilos }) =>
                  hilos[0].pila.at(-1)?.datos.map(({ id, valor }) => `${id} ${valor}`.trim()) ?? [],
              );
          expect(variables(3)).toEqual([
            ['marco-2/base:2 2'],
            ['marco-2/base:2 2', 'marco-2/n:3 0'],
            ['marco-2/base:2 2', 'marco-2/n:3 1'],
          ]);
          const delModulo = ['marco-1/Tabla:1', 'marco-1/n:4 7', 'marco-1/medir:5 len'];
          expect(variables(6)).toEqual([
            delModulo,
            [...delModulo, 'marco-1/n:6 0'],
            [...delModulo, 'marco-1/n:6 1'],
          ]);
          expect(variables(7)).toEqual([[...delModulo, 'marco-1/dobles:6']]);
        },
        PACIENCIA,
      );

      it(
        'mirar un objeto no llama a sus métodos, y su final se ve mientras ocurre',
        async () => {
          const codigo = [
            'class Nodo:',
            '    __slots__ = ("valor", "siguiente")',
            '    def __init__(self, valor):',
            '        self.valor = valor',
            '    def __repr__(self):',
            '        print("me han mirado")',
            '        return "Nodo"',
            '    def __del__(self):',
            '        print("adiós", self.valor)',
            'n = Nodo(1)',
            'n = None',
            'print("fin")',
          ].join('\n');
          expect(await grabar('vida', 'vida.py', codigo)).toMatchObject({ clase: 'guardado' });
          const grabada = await leer('vida');
          expect(grabada.instantes.at(-1)?.salida).toBe('adiós 1\nfin\n');
          const mientras = grabada.instantes.find(({ hilos }) => hilos[0].linea === 9);
          expect(mientras && vidas(mientras)).toEqual([true]);
          expect(enLaLinea(grabada, 9, 'bloque-1/0.valor')).toMatchObject({ valor: '1' });
          expect(grabada.instantes.at(-1)?.dinamica.map(({ estado }) => estado)).toEqual(['liberado']);
        },
        PACIENCIA,
      );

      it(
        'una excepción sin atender acaba el programa, y lo que escribe no delata al observador',
        async () => {
          const codigo = 'def f(n):\n    return 1 // n\nprint(f(1))\nf(0)\n';
          expect(await grabar('excepcion', 'excepcion.py', codigo)).toMatchObject({ clase: 'guardado' });
          const grabada = await leer('excepcion');
          expect(grabada.desenlace).toEqual({ clase: 'termina', codigo: 1 });
          expect(JSON.stringify(grabada)).not.toMatch(/sitecustomize|taller/u);
        },
        PACIENCIA,
      );

      it.each([
        [
          'hilos',
          'import threading\ndef f():\n    pass\nthreading.Thread(target=f).start()\n',
          'varios hilos',
        ],
        ['conjunto', 'print({"uno", "dos", "tres", "cuatro", "cinco"})\n', 'determinista'],
        ['roto', 'print(1\n', 'no se ha parado en ninguna línea'],
      ])(
        'no guarda lo que no puede asegurar: %s',
        async (nombre, codigo, motivo) => {
          expect(await grabar(nombre, `${nombre}.py`, codigo)).toEqual({
            clase: 'fallo',
            errores: [expect.stringContaining(motivo)],
          });
        },
        PACIENCIA,
      );
    },
  );

  describe.skipIf(!hay('javac', '-version') || !hay('java', '--add-modules', 'jdk.jdi', '-version'))(
    'en Java',
    () => {
      it(
        'la copia de una referencia, los campos, las variables static y las colecciones',
        async () => {
          const codigo = [
            'import java.util.*;',
            'public class Prueba {',
            '    static int hechos = 0;',
            '    static class Nodo {',
            '        int valor;',
            '        Nodo siguiente;',
            '        Nodo(int valor, Nodo siguiente) {',
            '            this.valor = valor;',
            '            this.siguiente = siguiente;',
            '            hechos++;',
            '        }',
            '    }',
            '    static int cambiar(Nodo n) {',
            '        n.valor = 9;',
            '        n = null;',
            '        return hechos;',
            '    }',
            '    public static void main(String[] args) {',
            '        Nodo lista = new Nodo(1, new Nodo(2, null));',
            '        Map<String, Integer> edades = new HashMap<>();',
            '        edades.put("ana", 30);',
            '        System.out.println(cambiar(lista));',
            '    }',
            '}',
          ].join('\n');
          expect(await grabar('referencias', 'Prueba.java', codigo)).toMatchObject({ clase: 'guardado' });
          const grabada = await leer('referencias');
          expect(grabada.desenlace).toEqual({ clase: 'termina', codigo: 0 });
          expect(grabada.herramientas['java']).toContain('version');
          expect(enLaLinea(grabada, 16, 'marco-2/lista:19')?.apuntaA).toMatch(/^bloque-\d+$/u);
          expect(
            grabada.instantes
              .find(({ hilos }) => hilos[0].linea === 16)
              ?.hilos[0].pila.map(({ funcion, datos }) => [funcion, datos.at(-1)?.valor]),
          ).toEqual([
            ['main', ''],
            ['Prueba.cambiar', 'null'],
          ]);
          const lista = String(enLaLinea(grabada, 22, 'marco-2/lista:19')?.apuntaA);
          expect(enLaLinea(grabada, 22, `${lista}/0.valor`)).toMatchObject({ tipo: 'int', valor: '1' });
          expect(enLaLinea(grabada, 23, `${lista}/0.valor`)).toMatchObject({ valor: '9' });
          expect(enLaLinea(grabada, 22, 'global/Prueba.hechos')).toMatchObject({ valor: '2' });
          expect(enLaLinea(grabada, 22, 'marco-2/edades:20')).toMatchObject({ tipo: 'Map<String, Integer>' });
          const edades = String(enLaLinea(grabada, 22, 'marco-2/edades:20')?.apuntaA);
          const treinta = String(enLaLinea(grabada, 22, `${edades}/0["ana"]`)?.apuntaA);
          expect(enLaLinea(grabada, 22, `${treinta}/0`)).toMatchObject({ tipo: 'Integer', valor: '30' });
          // La llave de «main» es el último instante, y no se repite.
          expect(lineas(grabada).slice(-2)).toEqual([16, 23]);
          expect(grabada.instantes.at(-1)?.salida).toBe('2\n');
        },
        PACIENCIA,
      );

      it(
        'una excepción que se salta dos funciones deja la pila como estaba',
        async () => {
          const codigo = [
            'public class Salto {',
            '    static int baja(int n) {',
            '        if (n == 0) throw new IllegalStateException("fondo");',
            '        return baja(n - 1);',
            '    }',
            '    public static void main(String[] args) {',
            '        try {',
            '            baja(1);',
            '        } catch (IllegalStateException e) {',
            '            System.out.println(e.getMessage());',
            '        }',
            '    }',
            '}',
          ].join('\n');
          expect(await grabar('salto', 'Salto.java', codigo)).toMatchObject({ clase: 'guardado' });
          const grabada = await leer('salto');
          expect(grabada.instantes.map(({ hilos }) => hilos[0].pila.length)).toEqual([1, 2, 2, 3, 1, 1, 1]);
          const excepcion = String(enLaLinea(grabada, 10, 'marco-1/e:9')?.apuntaA);
          expect(enLaLinea(grabada, 10, `${excepcion}/0`)).toMatchObject({ tipo: 'IllegalStateException' });
        },
        PACIENCIA,
      );

      it.each([
        ['Hilos', 'new Thread(() -> System.out.println(1)).start();', {}, 'varios hilos'],
        ['Azar', 'System.out.println(System.nanoTime());', {}, 'determinista'],
        ['Identidad', 'System.out.println(new Object());', {}, 'determinista'],
        ['SinDatos', 'int n = 1; n++;', { preparar: 'javac SinDatos.java' }, 'javac -g'],
      ])(
        'no guarda lo que no puede asegurar: %s',
        async (nombre, cuerpo, cambios, motivo) => {
          const codigo = `public class ${nombre} {\n    public static void main(String[] args) {\n        ${cuerpo}\n    }\n}\n`;
          expect(await grabar(nombre.toLowerCase(), `${nombre}.java`, codigo, cambios)).toEqual({
            clase: 'fallo',
            errores: [expect.stringContaining(motivo)],
          });
        },
        PACIENCIA,
      );
    },
  );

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
