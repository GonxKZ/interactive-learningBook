import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { programa } from './instrumento.ts';
import type { Accion, Configuracion, Estado, Politica } from './motor.ts';
import { motor, pintar, redondear } from './motor.ts';

const DE_C: readonly Politica[] = ['primero', 'primero-por-direccion', 'siguiente', 'mejor', 'peor'];

const sinPrograma = (politica: Politica, terreno: number, funde = true): Configuracion => ({
  politica,
  terreno,
  funde,
  programa: [],
});

const con = (politica: Politica, terreno: number, escrito: string, funde = true): Estado =>
  terminar(motor, motor.iniciar({ ...sinPrograma(politica, terreno, funde), programa: programa(escrito) }));

/** Los pasos que guardó la evidencia de un ejemplo de este capítulo. */
function pasosDe(ejemplo: string): readonly Record<'id' | 'salida' | 'errores', string>[] {
  const leido: unknown = JSON.parse(
    readFileSync(
      new URL(`../../../../ejemplos/asignador-por-dentro/${ejemplo}/resultados.json`, import.meta.url),
      'utf8',
    ),
  );
  const pasos = typeof leido === 'object' && leido !== null && 'pasos' in leido ? leido.pasos : null;
  if (!Array.isArray(pasos)) throw new Error(`«${ejemplo}» no tiene pasos`);
  return pasos.map((paso: unknown) => {
    const { id, salida, errores } = Object.fromEntries(Object.entries(paso ?? {}));
    return { id: String(id), salida: String(salida), errores: String(errores) };
  });
}

/** Lo que guardó la evidencia al ejecutar el programa en C. */
function salidaDeC(ejemplo: string, paso: string): string {
  const encontrado = pasosDe(ejemplo).find(({ id }) => id === paso);
  if (encontrado === undefined) throw new Error(`No hay ningún paso «${paso}»`);
  return encontrado.salida;
}

const enUnaLinea = (dibujo: string): string => dibujo.trim().replaceAll(/\s+/gu, ' ');

describe('hace lo mismo que asignador.c', () => {
  it('después de cada cosa que hace usar.c', () => {
    const pintados = salidaDeC('asignador', 'usar')
      .split('\n')
      .filter((linea) => linea !== '')
      .map((linea) => enUnaLinea(linea.slice(18)));
    const hechas = ['', 'a=100 b=100 c=100', '-b', 'd=40', '-a', '-d', '-c'];
    const nuestros = hechas.map((_, hasta) =>
      enUnaLinea(
        pintar(
          hasta === 0
            ? motor.iniciar(sinPrograma('primero', 4096))
            : con('primero', 4096, hechas.slice(1, hasta + 1).join(' ')),
        ),
      ),
    );
    expect(nuestros).toEqual(pintados);
  });

  it.each(['escenas', 'al-azar'])('en cada línea del paso «%s» de repartir.c', (paso) => {
    let estado = motor.iniciar(sinPrograma('primero', 1024));
    let miradas = 0;
    let politica: Politica = 'primero';
    let vivos = 0;
    for (const linea of salidaDeC('politicas', paso).split('\n')) {
      const cual = /^política (\d)$/u.exec(linea)?.[1];
      if (cual !== undefined) {
        politica = DE_C[Number(cual)] ?? 'primero';
        estado = motor.iniciar(sinPrograma(politica, paso === 'escenas' ? 496 : 1024));
        vivos = 0;
        continue;
      }
      const partes = /^(?<orden>\S+)(?<no> no)? \|(?<dibujo>.*)$/u.exec(linea)?.groups;
      if (partes === undefined) continue;
      const { orden = '', dibujo = '' } = partes;
      // En «escenas» cada política reparte dos veces, y la segunda empieza de nuevo por `a`.
      if (paso === 'escenas' && orden === 'a=230' && vivos > 0) {
        estado = motor.iniciar(sinPrograma(politica, 496));
      }
      vivos += 1;
      const antes = estado.sinSitio.length;
      estado = terminar(motor, { ...estado, programa: programa(orden) });
      expect(`${orden} ${enUnaLinea(pintar(estado))}`).toBe(`${orden} ${enUnaLinea(dibujo)}`);
      expect(estado.sinSitio.length > antes).toBe(partes['no'] !== undefined);
      miradas += 1;
    }
    expect(miradas).toBe(paso === 'escenas' ? 34 : 300);
  });

  it.each([
    [0, 24],
    [24, 24],
    [25, 40],
    [40, 40],
    [41, 56],
    [100, 104],
  ])('si se piden %i bytes, los útiles son %i, como en comparar.c', (pide, utiles) => {
    expect(redondear(pide) - 8).toBe(utiles);
  });
});

describe('cómo se busca', () => {
  /** Los huecos que se miran al hacer la última cosa de `escrito`. */
  function mirados(politica: Politica, antes: string, pide: string): number {
    const estado = con(politica, 496, antes);
    return terminar(motor, { ...estado, programa: programa(pide) }).mirados - estado.mirados;
  }
  const dosHuecos = 'a=230 b=24 c=160 d=24 -a -c';

  it('el primer ajuste se para en cuanto uno vale, y el mejor y el peor los miran todos', () => {
    expect(mirados('primero-por-direccion', dosHuecos, 'e=150')).toBe(1);
    expect(mirados('mejor', dosHuecos, 'e=150')).toBe(2);
    expect(mirados('peor', dosHuecos, 'e=150')).toBe(2);
  });

  it('si no cabe en ninguno, todos los miran todos y contestan que no', () => {
    for (const politica of DE_C) {
      expect(mirados(politica, dosHuecos, 'e=300')).toBe(2);
      expect(con(politica, 496, `${dosHuecos} e=300`).sinSitio).toEqual(['e']);
    }
  });

  it('el siguiente ajuste empieza donde se quedó', () => {
    const antes = con('siguiente', 512, 'a=50 b=50 c=50 d=50 -a -c e=24');
    // Ha servido `e` del hueco del final, y no del primero, que también valía.
    expect(antes.bloques.find(({ de }) => de?.nombre === 'e')?.en).toBe(264);
    expect(antes.porAqui).toBe(296);
  });
});

/** Lo primero que cuenta un paso. Un motor que da un paso y se calla está roto, y la prueba lo dice. */
function cuenta(estado: Estado, accion: Accion): string {
  const [suceso] = motor.reducir(estado, accion).sucesos;
  if (suceso === undefined)
    throw new Error(`El motor no ha contado nada al hacer «${motor.describir(accion, estado)}»`);
  return motor.narrar(suceso).texto;
}

describe('lo que hace el lector', () => {
  const hacer = (estado: Estado, ...acciones: readonly Accion[]) =>
    acciones.reduce((ultimo, accion) => motor.reducir(ultimo.estado, accion), {
      estado,
      sucesos: motor.reducir(estado, { tipo: 'paso' }).sucesos,
    });

  it('pide con la primera letra que no use nadie', () => {
    const { estado } = hacer(con('primero', 512, 'a=10 b=10 -a'), { tipo: 'pedir', bytes: 5 });
    expect(estado.enCurso).toMatchObject({ fase: 'mirar', nombre: 'a', bytes: 5, mide: 32 });
  });

  it('no usa una letra que el programa vaya a usar después', () => {
    const inicio = motor.iniciar({ ...sinPrograma('primero', 512), programa: programa('a=10 b=10') });
    expect(hacer(inicio, { tipo: 'pedir', bytes: 5 }).estado.enCurso).toMatchObject({ nombre: 'c' });
  });

  it('tiene que esperar a que acabe lo que está a medias', () => {
    const { estado } = hacer(con('primero', 512, 'a=10'), { tipo: 'pedir', bytes: 5 });
    expect(hacer(estado, { tipo: 'liberar', nombre: 'a' }).estado).toBe(estado);
    expect(cuenta(estado, { tipo: 'pedir', bytes: 1 })).toContain('a medias');
  });

  it.each([-1, 1.5, 513, Number.NaN])('no puede pedir %d bytes', (bytes) => {
    const estado = con('primero', 512, 'a=10');
    expect(hacer(estado, { tipo: 'pedir', bytes }).estado).toBe(estado);
    expect(cuenta(estado, { tipo: 'pedir', bytes })).toContain('entre 0 y los que mide el terreno');
  });

  it('puede pedir 0 bytes y todos los del terreno', () => {
    const estado = con('primero', 512, 'a=10');
    expect(terminar(motor, hacer(estado, { tipo: 'pedir', bytes: 0 }).estado).bloques[1]).toMatchObject({
      mide: 32,
    });
    expect(terminar(motor, hacer(estado, { tipo: 'pedir', bytes: 512 }).estado).sinSitio).toEqual(['b']);
  });

  it('se entera de que liberar dos veces es comportamiento indefinido', () => {
    const estado = con('primero', 512, 'a=10 -a');
    expect(hacer(estado, { tipo: 'liberar', nombre: 'a' }).estado).toBe(estado);
    expect(cuenta(estado, { tipo: 'liberar', nombre: 'a' })).toContain('comportamiento indefinido');
  });

  it('se queda sin letras con veintiséis bloques vivos', () => {
    const todos = Array.from('abcdefghijklmnopqrstuvwxyz', (letra) => `${letra}=1`).join(' ');
    const estado = con('primero', 1024, todos);
    expect(cuenta(estado, { tipo: 'pedir', bytes: 1 })).toContain('por cada letra');
    expect(hacer(estado, { tipo: 'pedir', bytes: 1 }).estado).toBe(estado);
  });

  it('cuando el programa acaba, un paso más no hace nada', () => {
    const estado = con('primero', 512, 'a=10');
    expect(motor.siguiente(estado)).toBeNull();
    expect(hacer(estado, { tipo: 'paso' }).estado).toBe(estado);
    expect(motor.describir({ tipo: 'paso' }, estado)).toBe('No queda nada por hacer');
  });
});

describe('cómo lo cuenta', () => {
  /** Lo que se lee y cómo se llama cada paso, desde el principio hasta que acaba `escrito`. */
  function relato(politica: Politica, terreno: number, antes: string, escrito: string, funde = true) {
    const leido: string[] = [];
    const desde: Estado = { ...con(politica, terreno, antes, funde), programa: programa(escrito) };
    terminar(motor, desde, (accion, estado) => {
      leido.push(`${motor.describir(accion, estado)}. ${cuenta(estado, accion)}`);
    });
    return leido;
  }

  it('una petición que parte un hueco', () => {
    expect(relato('primero', 512, 'a=100', 'b=100')).toEqual([
      'El programa pide 100 bytes para `b`. Alguien pide 100 bytes para `b`. Con la etiqueta y el redondeo hace falta un bloque de 112.',
      'Mirar el hueco que toca. Mira un hueco de 384. Caben 112, así que se queda con él sin mirar más.',
      'Colocar `b` en el hueco elegido. Parte el hueco de 384. Los primeros 112 son para `b` y los otros 272 vuelven a la lista.',
    ]);
  });

  it('un liberar con los dos vecinos libres', () => {
    expect(relato('primero', 512, 'a=100 b=100 c=100 -a', '-b')).toEqual([
      'El programa libera `b`. Alguien libera `b`. Ocho bytes más atrás de su dirección está la etiqueta, que dice que mide 112.',
      'Mirar al vecino de detrás. Suma su tamaño a su dirección y llega al vecino de detrás. Está ocupado, así que lo deja en paz.',
      'Mirar al vecino de delante. El vecino de delante está libre. Su pie dice que mide 112, así que retrocede hasta su principio y quedan 224 seguidos.',
      'Meter el hueco en la lista. Escribe la etiqueta y el pie de un hueco de 224 y lo mete en la lista.',
    ]);
  });

  it('una comparación de huecos, con el que gana, el que no y el que no llega', () => {
    const leido = relato('mejor', 1024, 'a=230 b=24 c=160 d=24 e=100 f=24 -a -c -e', 'g=150');
    expect(leido.slice(1, 5)).toEqual([
      'Mirar el hueco que toca. Mira un hueco de 240. De momento es el elegido, y sigue comparando mientras queden otros.',
      'Mirar el hueco que toca. Mira un hueco de 176. De momento es el elegido, y sigue comparando mientras queden otros.',
      'Mirar el hueco que toca. Mira un hueco de 112. No llega a 160.',
      'Mirar el hueco que toca. Mira un hueco de 384. Cabría, pero ya había uno que le gusta más.',
    ]);
    expect(leido.at(-1)).toContain('Sobrarían 16, que no llegan para otro hueco. Los 176 van enteros a `g`.');
  });

  it('un hueco que mide justo lo que hace falta', () => {
    expect(relato('primero', 512, 'a=100 b=10 -a', 'c=100').at(-1)).toContain(
      'El hueco mide justo 112. Entero para `c`.',
    );
  });

  it('distingue que no haya sitio de que no haya sitio seguido', () => {
    expect(relato('primero', 352, 'a=100 b=100 c=100 -a -c', 'd=200').at(-1)).toContain(
      'Hay 224 bytes libres, pero no seguidos',
    );
    expect(relato('primero', 352, 'a=100 b=100 c=100', 'd=200').at(-1)).toBe(
      'Se acaba la lista. No queda ningún hueco por mirar, y `pedir` devuelve `nullptr`.',
    );
  });

  it('si no se juntan los huecos, liberar no pregunta a nadie', () => {
    expect(relato('primero', 512, 'a=100 b=100 -a', '-b', false)).toHaveLength(2);
  });
});

describe('las piezas', () => {
  /** Una función, para que el motor solo trabaje dentro de una prueba, y no al cargar este archivo. */
  const unHueco = (): Estado => con('primero-por-direccion', 496, 'a=230 b=24 c=160 d=24 -a');
  const ver = (id: string, de = unHueco()) => motor.examinar(de, id);

  it('la etiqueta suma el tamaño y las dos marcas, como en bytes.c', () => {
    expect(ver('bloque-8/etiqueta')?.valor).toBe('242');
    expect(ver('bloque-248/etiqueta')?.valor).toBe('33');
    expect(ver('bloque-280/etiqueta')?.valor).toBe('179');
    expect(ver('final')?.valor).toBe('3');
    expect(ver('final', con('primero', 496, 'a=1'))?.valor).toBe('1');
    expect(ver('bloque-8/etiqueta')?.explicacion).toBe(
      'Ocho bytes. Guardan 240 más 2, porque el bloque de delante también lo está.',
    );
    expect(ver('bloque-248/etiqueta')?.explicacion).toBe(
      'Ocho bytes. Guardan 32 más 1, porque está ocupado.',
    );
  });

  it('un hueco tiene enlaces y pie, y un bloque ocupado, datos', () => {
    expect(ver('bloque-8')).toMatchObject({
      nombre: 'Hueco del byte 8',
      valor: '240 bytes',
      padre: 'terreno',
    });
    expect(ver('bloque-8')?.partes).toEqual(
      ['etiqueta', 'siguiente', 'anterior', 'pie'].map((parte) => `bloque-8/${parte}`),
    );
    expect(ver('bloque-8/pie')?.valor).toBe('240');
    expect(ver('bloque-8/datos')).toBeNull();
    expect(ver('bloque-248')?.partes).toEqual(['bloque-248/etiqueta', 'bloque-248/datos']);
    expect(ver('bloque-248/pie')).toBeNull();
    expect(ver('bloque-248/siguiente')).toBeNull();
    expect(ver('bloque-248/datos')).toMatchObject({ valor: '24 bytes pedidos de 24' });
    expect(ver('bloque-280/datos')?.explicacion).toContain('Empiezan en el byte 288');
    expect(ver('bloque-280/datos')?.explicacion).toContain('Sobran 8');
  });

  it('los enlaces van de hueco en hueco y acaban en la lista', () => {
    const dos = con('primero-por-direccion', 496, 'a=230 b=24 c=160 d=24 -a -c');
    expect(ver('lista', dos)?.valor).toBe('8 → 280');
    expect(ver('bloque-8/siguiente', dos)?.valor).toBe('el 280');
    expect(ver('bloque-280/anterior', dos)?.valor).toBe('el 8');
    expect(ver('bloque-280/siguiente', dos)?.relaciones[0]?.hacia).toBe('lista');
    expect(ver('bloque-8/anterior', dos)?.valor).toBe('el principio de la lista');
  });

  it('las cuentas separan lo que sobra dentro de lo que no se puede juntar', () => {
    const dos = con('primero-por-direccion', 496, 'a=230 b=24 c=160 d=20 -a -c');
    expect(ver('cuentas/libre', dos)?.valor).toBe('416');
    expect(ver('cuentas/mayor', dos)?.valor).toBe('240');
    expect(ver('cuentas/dentro', dos)?.valor).toBe('4');
    expect(ver('cuentas/mirados', dos)?.valor).toBe('4');
    expect(ver('cuentas', dos)?.valor).toBe('2 huecos, 6 operaciones');
  });

  it.each([
    'bloque-9',
    'bloque-08',
    'bloque-8/otra',
    'cuentas/otra',
    'peticion',
    'por-aqui',
    'nada',
    'bloque-8/etiqueta/x',
  ])('no existe «%s»', (id) => {
    expect(ver(id)).toBeNull();
  });

  it('mientras se libera un bloque, sigue marcado como ocupado', () => {
    const inicio = { ...unHueco(), programa: programa('-b') };
    const despues = motor.reducir(inicio, { tipo: 'paso' }).estado;
    expect(ver('bloque-248', despues)?.explicacion).toContain('Se está liberando');
    expect(ver('peticion', despues)).toMatchObject({
      valor: '`liberar(b)`',
      explicacion: 'Ahora mira al vecino de detrás.',
    });
  });

  it('lo que se traga un bloque al liberarse no sobra dentro de él', () => {
    // Sobran 2 en `a` y 4 en `d`. En `b`, que se libera y junta el hueco de detrás, no sobra nada: ya no es de nadie.
    const inicio = con('primero-por-direccion', 496, 'a=230 b=24 c=160 d=20 -c');
    expect(ver('cuentas/dentro', inicio)?.valor).toBe('6');
    let estado: Estado = { ...inicio, programa: programa('-b') };
    for (const mide of [32, 208]) {
      estado = motor.reducir(estado, { tipo: 'paso' }).estado;
      expect(ver('cuentas/dentro', estado)?.valor).toBe('6');
      expect(ver('bloque-248/datos', estado)).toMatchObject({
        nombre: 'El hueco que deja `b`, en el byte 256',
        valor: `${mide - 8} bytes`,
      });
    }
  });
});
