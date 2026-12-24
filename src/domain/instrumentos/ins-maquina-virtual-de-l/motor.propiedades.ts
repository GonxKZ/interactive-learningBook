import { readFileSync } from 'node:fs';
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { huecosDe, mostrarValor, preparar } from '#dominio/lenguaje-l/index.ts';
import { mesaDeLaMaquinaDeL } from './instrumento.ts';

const { motor, escenarios } = mesaDeLaMaquinaDeL;

probarAccionesDelLector(
  mesaDeLaMaquinaDeL,
  fc.constantFrom('paso' as const, 'linea' as const, 'volver' as const, 'final' as const),
);

type Estado = ReturnType<typeof motor.iniciar>;

/** Todos los estados de un programa, el primero incluido. */
function recorrer(fuente: string): readonly Estado[] {
  const estados = [motor.iniciar({ fuente })];
  for (let estado = estados[0]; estado !== undefined;) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
    estados.push(estado);
  }
  return estados;
}

const salidaDe = (estados: readonly Estado[]): readonly string[] => estados.at(-1)?.escrito ?? [];

/** Los valores que ha dejado una operación y que esperan a otra. */
function dePaso({ fuente, nucleo }: Estado): number {
  const { preparado } = preparar(fuente);
  if (preparado === null) return 0;
  return huecosDe(nucleo, preparado).filter(({ clase }) => clase === 'paso').length;
}

const escena = (id: string) => {
  const una = escenarios.find((otra) => otra.id === id);
  if (una === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return una;
};
const ejemplo = (nombre: string): string => readFileSync(`ejemplos/maquina-virtual/de-l/${nombre}`, 'utf8');

/** El estado de una escena en uno de sus pasos. */
function enElPaso(id: string, paso: number): Estado {
  const { configuracion, preparacion = [] } = escena(id);
  let estado = motor.iniciar(configuracion);
  for (const accion of [...preparacion, ...Array.from({ length: paso }, () => 'paso' as const)])
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

describe('un-bucle', () => {
  const { fuente } = escena('un-bucle').configuracion;

  it('escribe la suma de los tres cuadrados', () => {
    expect(salidaDe(recorrer(fuente))).toEqual(['5']);
  });

  it('con la multiplicación delante espera un valor menos', () => {
    const cambiado = fuente.replace('s = s + i * i;', 's = i * i + s;');
    expect(cambiado).not.toBe(fuente);
    expect(Math.max(...recorrer(fuente).map(dePaso))).toBe(3);
    expect(Math.max(...recorrer(cambiado).map(dePaso))).toBe(2);
    expect(salidaDe(recorrer(cambiado))).toEqual(['5']);
  });
});

describe('una-variable-que-se-muda', () => {
  it('es el programa del capítulo', () => {
    expect(escena('una-variable-que-se-muda').configuracion.fuente).toBe(ejemplo('escapa.l'));
  });

  it('en el DEVUELVE de `busca` la celda se queda con el 8 y sus lugares desaparecen', () => {
    const [antes, despues] = [
      enElPaso('una-variable-que-se-muda', 13),
      enElPaso('una-variable-que-se-muda', 14),
    ];
    expect(motor.describir('paso', antes)).toBe('Ejecutar `DEVUELVE`');
    expect(antes.nucleo.celdas).toEqual([{ clase: 'abierta', lugar: 5 }]);
    expect(despues.nucleo.celdas).toEqual([{ clase: 'cerrada', valor: 8n }]);
    expect([antes, despues].map(({ nucleo }) => nucleo.marcos.length)).toEqual([2, 1]);
    expect([antes, despues].map(({ nucleo }) => nucleo.pila.length)).toEqual([7, 2]);
  });

  it('llega al final dentro de su tira', () => {
    const ultimo = enElPaso('una-variable-que-se-muda', escena('una-variable-que-se-muda').horizonte);
    expect(motor.siguiente(ultimo)).toBeNull();
    expect(ultimo.escrito).toEqual(['8']);
  });
});

describe('dos-que-comparten', () => {
  it('es el programa del capítulo', () => {
    expect(escena('dos-que-comparten').configuracion.fuente).toBe(ejemplo('comparte.l'));
  });

  it('con la solución del ejercicio, las dos funciones comparten una celda cerrada', () => {
    const estados = recorrer(ejemplo('par.l'));
    const cerradas = estados.map(({ nucleo: { celdas } }) =>
      celdas.map((celda) => (celda.clase === 'cerrada' ? mostrarValor(celda.valor) : 'abierta')).join(),
    );
    expect(cerradas.filter((una, lugar) => una !== cerradas[lugar - 1])).toEqual([
      '',
      'abierta',
      '0',
      '1',
      '',
    ]);
    expect(salidaDe(estados)).toEqual(['1']);
  });
});

/** Una estructura, una función con parámetros, otra que se lleva una variable y un bucle con un salto dentro. */
const DE_TODO = `estructura Punto { x: Ent, y: Ent }
fn suma(p: Punto, mas: Ent) -> Ent { devuelve p.y + mas; }
fn cuenta() -> fn() {
    var total = 30;
    devuelve fn() {
        total = total + suma(Punto { x: 1, y: 7 }, 3);
        escribe(texto(total));
    };
}
fn principal() {
    sea apunta = cuenta();
    para i en 0..2 {
        si i < 1 { apunta(); }
    }
}
`;

describe('la nota de la instrucción que toca', () => {
  const notas = recorrer(DE_TODO).flatMap((estado) => {
    const pieza = motor.examinar(estado, 'instruccion');
    return pieza === null ? [] : [{ estado, pieza }];
  });
  const laDe = (valor: string) => {
    const nota = notas.find(({ pieza }) => pieza.valor === `\`${valor}\``);
    if (nota === undefined) throw new Error(`no se ha ejecutado ninguna ${valor}`);
    return nota;
  };

  it.each([
    ['SUMA_E', 'No lleva operando. Sale de la línea 2 del programa.'],
    ['CONST 1', 'El 1 es el lugar de `2` entre las constantes de la función.'],
    [
      'LOCAL_CARGA 0',
      'El 0 es el lugar de `apunta` contando desde encima de la función. En la pila es el 1.',
    ],
    [
      'LOCAL_CARGA 1',
      'El 1 es el lugar del contador del bucle contando desde encima de la función. En la pila es el 2.',
    ],
    ['GLOBAL_CARGA 7', 'El 7 es el lugar de `suma` entre lo que se declara fuera de las funciones.'],
    ['CAPTURA_CARGA 0', 'El 0 es el lugar de `total` entre las variables que la función se llevó de fuera.'],
    ['NUEVO 1', 'El 1 es el lugar de `Punto` entre las estructuras del programa.'],
    ['FIJA 1', 'El 1 es el lugar de `y` entre los campos de la estructura.'],
    ['CAMPO 1', 'El 1 es el lugar de `y` entre los campos de la estructura.'],
    ['LLAMA 0', 'El 0 es cuántos argumentos recibe la función, que está en lo alto de la pila.'],
    ['LLAMA 2', 'El 2 es cuántos argumentos recibe la función, que está en la pila debajo de ellos.'],
    [
      'NATIVA 0 1',
      'El 0 es el lugar de `escribe` entre las funciones de la biblioteca, y el 1, cuántos argumentos recibe.',
    ],
  ])('%s', (valor, dice) => {
    expect(laDe(valor).pieza.explicacion).toContain(dice);
  });

  it('un salto dice cuánto avanza o retrocede, y a qué byte lleva', () => {
    const saltos = notas.filter(({ pieza }) => /^`(?:SALTA|VUELTA)/u.test(pieza.valor));
    for (const { estado, pieza } of saltos) {
      const [, cuanto = '', adonde = ''] =
        /^El (\d+) es cuántos bytes hay que (?:avanzar|retroceder) desde el final de la instrucción\. Lleva al (\d+)\./u.exec(
          pieza.explicacion,
        ) ?? [];
      const { donde = -1 } = estado.nucleo.marcos.at(-1) ?? {};
      const final = donde + 3;
      expect(pieza.valor).toContain(` ${cuanto}\``);
      expect(Number(adonde)).toBe(
        pieza.valor.startsWith('`VUELTA') ? final - Number(cuanto) : final + Number(cuanto),
      );
    }
    expect(new Set(saltos.map(({ pieza }) => pieza.valor.split(' ')[0]))).toEqual(
      new Set(['`SALTA_SI_FALSO', '`VUELTA']),
    );
  });

  it('lleva a lo que usa: la fila de la variable, su celda o la función a la que llama', () => {
    const LLEVA: readonly (readonly [RegExp, RegExp])[] = [
      [/^`LOCAL_/u, /^hueco-/u],
      [/^`CAPTURA_/u, /^celda-/u],
      [/^`LLAMA /u, /^hueco-/u],
    ];
    for (const { estado, pieza } of notas) {
      const [, adonde] = LLEVA.find(([cual]) => cual.test(pieza.valor)) ?? [];
      expect(pieza.relaciones).toHaveLength(adonde === undefined ? 0 : 1);
      const [relacion] = pieza.relaciones;
      if (relacion === undefined || adonde === undefined) continue;
      expect(relacion.hacia).toMatch(adonde);
      const usada = motor.examinar(estado, relacion.hacia);
      if (pieza.valor.startsWith('`LLAMA ')) expect(usada?.valor).toMatch(/^`fn/u);
      const [, nombre] = /el lugar del? (.+?) contando/u.exec(pieza.explicacion) ?? [];
      if (nombre !== undefined) expect(usada?.nombre).toContain(nombre);
    }
  });
});

describe('cada lugar de la pila dice por qué hay algo en él', () => {
  const estados = recorrer(`sea dos = 1 + 1;\n${DE_TODO}`);
  const explicaciones = (nombre: string): readonly string[] =>
    Array.from(
      new Set(
        estados.flatMap((estado) =>
          estado.nucleo.pila.flatMap((_, lugar) => {
            const pieza = motor.examinar(estado, `hueco-${lugar}`);
            return pieza?.nombre.startsWith(`${nombre}, en`) === true ? [pieza.explicacion] : [];
          }),
        ),
      ),
    );

  it.each([
    ['Variable `total`', 'Se quedó en la pila al declararla. Su sitio no cambia mientras dure su bloque.'],
    ['Variable `apunta`', 'Se quedó en la pila al declararla. Su sitio no cambia mientras dure su bloque.'],
    ['Variable `i`', 'Es una copia de por dónde va el bucle. Cada vuelta hace la suya.'],
    ['Parámetro `p`', 'Quien llama dejó aquí el argumento. Para la función es una variable más.'],
    ['Parámetro `mas`', 'Quien llama dejó aquí el argumento. Para la función es una variable más.'],
    [
      'El contador del bucle',
      'La ha puesto el `para`, y el programa no puede nombrarla. Se va cuando acaba el bucle.',
    ],
    [
      'El límite del bucle',
      'La ha puesto el `para`, y el programa no puede nombrarla. Se va cuando acaba el bucle.',
    ],
    [
      'La función que se ejecuta',
      'Quien llama deja aquí la función, debajo de los argumentos. Al volver, el resultado ocupa su sitio.',
    ],
    [
      'Un sitio vacío',
      'Se está calculando el valor de una declaración, y no hay ninguna función a la que llamar. El resultado ocupará este sitio.',
    ],
    [
      'El resultado',
      'Es lo que queda en la pila al acabar. Se lo lleva el anfitrión, que es quien lo había pedido.',
    ],
  ])('%s', (nombre, dice) => {
    expect(explicaciones(nombre)).toEqual([dice]);
  });
});
