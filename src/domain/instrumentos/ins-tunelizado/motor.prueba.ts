import { describe, expect, it } from 'vitest';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDelTunelizado } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const SEGUIR: Accion = { tipo: 'seguir' };

function escena(id: string): Escenario<Configuracion, Estado, Accion> {
  const encontrada = mesaDelTunelizado.escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

function jugar(configuracion: Configuracion): {
  readonly relato: readonly string[];
  readonly estado: Estado;
} {
  const relato: string[] = [];
  let estado = motor.iniciar(configuracion);
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, SEGUIR);
    relato.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { relato, estado };
}

const otra = (id: string): Configuracion => escena(id).comparar?.configuracion ?? escena(id).configuracion;

describe('la bola de fuego', () => {
  it('hacia el oeste pasa entre las dos caras', () => {
    const { relato, estado } = jugar(escena('hacia-el-oeste').configuracion);
    expect(relato).toEqual([
      'La bola avanza 20 unidades y no toca nada. Por el camino quedan 8 unidades sin mirar. Hasta la pared quedan 7,3 unidades.',
      'La bola avanza 20 unidades y no toca nada. Por el camino quedan 8 unidades sin mirar. Ha cruzado la cara de delante sin tocarla, y está entre las dos.',
      'La bola avanza 20 unidades y ya está al otro lado de la pared. Nunca se la ha visto tocándola.',
    ]);
    expect(motor.examinar(estado, 'cuerpo')?.valor).toBe('al otro lado de la pared');
    expect(motor.examinar(estado, 'sin-mirar/2')).toMatchObject({
      valor: '8 unidades',
      explicacion:
        'La bola ha pasado por aquí entre dos miradas, y no lo tocaba en ninguna. Aquí ha caído una de sus dos caras.',
    });
  });

  it('hacia el este se mira el doble de veces, y se para', () => {
    const { relato, estado } = jugar(otra('hacia-el-oeste'));
    expect(relato.at(-1)).toBe(
      'La bola avanza 10 unidades y toca la cara de delante de la pared. Ahí se para.',
    );
    expect(motor.examinar(estado, 'pared/1')?.valor).toBe('tocada');
    expect(motor.examinar(estado, 'pared/2')?.valor).toBe('sin tocar');
    expect(motor.examinar(estado, 'mirada/3')?.explicacion).toBe(
      'Es del paso 2. Ha avanzado 10 unidades desde la anterior.',
    );
  });

  it('con 20 de grosor pasa la que con 16 se paraba', () => {
    const una = escena('mas-gruesa');
    const { estado } = jugar(una.configuracion);
    expect(estado.fase).toEqual({ tipo: 'al-otro-lado', sacado: false });
    expect(jugar(otra('mas-gruesa')).estado.fase).toEqual({ tipo: 'parado', cara: 2 });
    expect(una.prediccion?.segun).toBe('esta-historia');
    if (una.prediccion?.segun !== 'esta-historia') return;
    const final = [{ estado, terminada: true }] as const;
    expect(una.prediccion.opciones[una.prediccion.correcta(final)]).toBe('Dos de cada cinco');
  });
});

describe('la pelota', () => {
  it('sale por debajo de un suelo fino, y por arriba de uno grueso', () => {
    expect(jugar(escena('suelo-fino').configuracion).relato.slice(-2)).toEqual([
      'La pelota avanza 33,3 cm y aparece metida en el suelo. Para sacarla por arriba hay que moverla 21,2 cm, y por abajo, 8,8 cm.',
      'Se la saca por donde menos hay que moverla. Son 8,8 cm hacia abajo, y se queda debajo del suelo.',
    ]);
    const { relato, estado } = jugar(otra('suelo-fino'));
    expect(relato.at(-1)).toBe(
      'Se la saca por donde menos hay que moverla. Son 21,2 cm hacia arriba, y se queda encima del suelo.',
    );
    expect(estado.x).toBe(-10);
    expect(motor.examinar(estado, 'cuerpo')?.valor).toBe('encima del suelo');
  });

  it('no se mete si no puede avanzar más que el hueco', () => {
    const { relato, estado } = jugar(otra('sin-pasar-del-hueco'));
    expect(relato).toEqual([
      'La pelota avanza 75 cm y no toca nada. Hasta el suelo quedan 20,6 cm.',
      'La pelota iba a avanzar 75 cm, y hasta el suelo solo quedan 20,6 cm. Avanza eso y se queda apoyada.',
    ]);
    expect(motor.examinar(estado, 'cuerpo')?.valor).toBe('apoyada en el suelo');
    expect(motor.examinar(estado, 'salidas')?.valor).toBe('0 de 100 atraviesan');
  });
});

describe('lo que no se puede', () => {
  it('cuando ha acabado, seguir no cambia nada', () => {
    const { estado } = jugar(escena('libre').configuracion);
    const paso = motor.reducir(estado, SEGUIR);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['La bola ya no avanza más.']);
    expect(motor.describir(SEGUIR, estado)).toBe('Ya no avanza más');
  });

  it('no hay piezas inventadas', () => {
    const { estado } = jugar(escena('suelo-fino').configuracion);
    for (const id of [
      '',
      'pared/1',
      'pared/3',
      'mirada/',
      'mirada/9',
      'sin-mirar/0',
      'sin-mirar/2/1',
      'nada',
    ])
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('las medidas imposibles se llevan a las más próximas', () => {
    const { configuracion } = motor.iniciar({
      ...escena('libre').configuracion,
      radio: 0,
      avance: Number.NaN,
      grosor: -4,
      salida: 100.5,
    });
    expect(configuracion).toMatchObject({ radio: 1, avance: 1, grosor: 1, salida: 99 });
  });
});

describe('lo que va a pasar', () => {
  it('se dice antes de cada paso', () => {
    const suelo = motor.iniciar(escena('suelo-fino').configuracion);
    expect(motor.describir(SEGUIR, suelo)).toBe('Avanzar 33,3 cm y mirar');
    const dentro = motor.reducir(motor.reducir(suelo, SEGUIR).estado, SEGUIR).estado;
    expect(motor.describir(SEGUIR, dentro)).toBe('Sacarla del suelo por el lado más corto');
    expect(motor.describir(SEGUIR, motor.iniciar(otra('sin-pasar-del-hueco')))).toBe(
      'Avanzar 75 cm, o el hueco si es menor',
    );
  });
});
