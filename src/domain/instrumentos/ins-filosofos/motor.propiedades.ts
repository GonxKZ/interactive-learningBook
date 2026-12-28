import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeLosFilosofos } from './instrumento.ts';
import { AL_PRINCIPIO, duenoDe, TODOS } from './mesa.ts';
import type { NombreDePlan, Situacion } from './mesa.ts';
import type { Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLosFilosofos;

/** Los pasos de una historia hasta que acaba sola, con lo que se dice en cada uno. */
function historia(configuracion: Configuracion) {
  const pasos: { readonly antes: string; readonly dicho: string; readonly estado: Estado }[] = [];
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const antes = motor.describir(accion, estado);
    const paso = motor.reducir(estado, accion);
    estado = paso.estado;
    pasos.push({ antes, estado, dicho: paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ') });
  }
  return { estado, pasos };
}

function deLaEscena(id: string): readonly [ReturnType<typeof historia>, ReturnType<typeof historia>] {
  const escena = escenarios.find((una) => una.id === id);
  if (escena?.comparar === undefined) throw new Error(`Falta la escena ${id}`);
  return [historia(escena.configuracion), historia(escena.comparar.configuracion)];
}

/** Mueve a unos cuantos, uno detrás de otro. */
const mover = (plan: NombreDePlan, ...quienes: readonly number[]): Estado =>
  quienes.reduce(
    (estado, quien) => motor.reducir(estado, { tipo: 'mueve', quien }).estado,
    motor.iniciar({ plan, turnos: [] }),
  );
const situacionDe = ({ van, colas }: Situacion): Situacion => ({ van, colas });

const PLAN = fc.constantFrom<NombreDePlan>(
  ...(['izquierdo', 'uno-al-reves', 'numerados', 'una-silla-menos', 'lo-suelta', 'por-turno'] as const),
);
const QUIENES = fc.array(fc.nat(4), { maxLength: 60 });

describe('todos a la vez', () => {
  const [izquierdo, numerados] = deLaEscena('todos-a-la-vez');

  it('con el izquierdo primero se paran en diez pasos, los que imprime el programa', () => {
    expect(izquierdo.pasos).toHaveLength(10);
    expect(izquierdo.pasos.map(({ antes }) => antes).slice(0, 4)).toEqual([
      ...['El 0 se sienta', 'El 0 coge el palillo 0', 'El 1 se sienta', 'El 1 coge el palillo 1'],
    ]);
    expect(izquierdo.pasos.at(-1)?.dicho).toBe(
      'El 4 coge el palillo 4. Le falta el 0. Cada uno tiene un palillo y espera el de su vecino, y ya no puede moverse nadie.',
    );
    expect(izquierdo.estado.comidas).toEqual([0, 0, 0, 0, 0]);
  });

  it('con los palillos numerados comen los cinco', () => {
    expect(numerados.estado.comidas).toEqual([1, 1, 1, 1, 1]);
    expect(numerados.pasos.slice(8, 12).map(({ dicho }) => dicho)).toEqual([
      'El 4 se sienta. Va a empezar por el palillo 0.',
      'El 4 mira el palillo 0, que lo tiene el 0. No puede hacer nada.',
      'El 3 coge el palillo 4 y ya tiene los dos.',
      'El 3 come, deja los dos palillos en la mesa y se va a pensar.',
    ]);
  });
});

describe('el que mira en mal momento', () => {
  const [sinTurno, porTurno] = deLaEscena('uno-no-come');

  it('sin turno el 2 mira cuatro veces y no come', () => {
    expect(sinTurno.estado.comidas).toEqual([0, 3, 0, 0, 0]);
    expect(motor.examinar(sinTurno.estado, 'filosofo-2')?.valor).toBe(
      'sentado, sin palillos, ha mirado 4 veces en vano',
    );
    // Y puede seguir así siempre: la mesa está igual que cinco pasos antes.
    expect(situacionDe(sinTurno.estado)).toEqual(situacionDe(sinTurno.pasos.at(-6)?.estado ?? AL_PRINCIPIO));
  });

  it('con turno lo pide una vez y come', () => {
    expect(porTurno.estado.comidas).toEqual([0, 1, 1, 0, 0]);
    expect(porTurno.pasos[4]?.dicho).toBe('El 2 pide el palillo 2, que es ahora del 1. Será el siguiente.');
    expect(porTurno.pasos[10]?.dicho).toBe(
      'El 1 ya tiene pedido el palillo 2, y antes va el 2. Sigue esperando.',
    );
  });
});

describe('o lo suelta', () => {
  it('soltando y volviendo a coger, los cinco se mueven y la mesa vuelve a estar como estaba', () => {
    const libre = escenarios.find(({ id }) => id === 'libre');
    const { pasos, estado } = historia(libre?.configuracion ?? { plan: 'lo-suelta', turnos: [] });
    expect(pasos).toHaveLength(40);
    expect(estado.comidas).toEqual([0, 0, 0, 0, 0]);
    expect(pasos[10]?.dicho).toBe('El 0 ve que el otro lo tiene el 1, y suelta el 0.');
    const [diez, veinte] = [pasos[9]?.estado, pasos[19]?.estado];
    expect(situacionDe(diez ?? AL_PRINCIPIO)).toEqual(situacionDe(veinte ?? AL_PRINCIPIO));
  });

  it('los cinco no pueden soltar seguidos: el último encuentra libre el que le falta', () => {
    const cuatro = mover('lo-suelta', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 0, 1, 2, 3);
    expect(cuatro.van).toEqual([0, 0, 0, 0, 1]);
    expect(motor.describir({ tipo: 'mueve', quien: 4 }, cuatro)).toBe('El 4 coge el palillo 0');
  });
});

describe('los demás planes', () => {
  it('el que empieza al revés rompe el corro, y sin silla nadie se sienta', () => {
    expect(mover('uno-al-reves', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4).van).toEqual([1, 1, 1, 1, 0]);
    const llena = mover('una-silla-menos', 0, 1, 2, 3);
    const { sucesos } = motor.reducir(llena, { tipo: 'mueve', quien: 4 });
    expect(motor.describir({ tipo: 'mueve', quien: 4 }, llena)).toBe('El 4 busca silla');
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'El 4 se queda de pie. Hay 4 sillas y están ocupadas.',
    ]);
  });

  propiedad.prop([PLAN, QUIENES])(
    'nadie tiene un palillo que no sea suyo, y al comer los deja',
    (plan, quienes) => {
      const estado = mover(plan, ...quienes);
      for (const palillo of TODOS) {
        const dueno = duenoDe(estado, palillo, plan);
        expect([null, palillo, (palillo + 4) % 5]).toContain(dueno);
        if (dueno !== null) expect(estado.colas[palillo]?.[0]).toBe(dueno);
      }
      const enLaMano = estado.van.reduce<number>((suma, lleva) => suma + (lleva === 'piensa' ? 0 : lleva), 0);
      expect(TODOS.filter((palillo) => duenoDe(estado, palillo, plan) !== null)).toHaveLength(enLaMano);
    },
  );
});

describe('las piezas', () => {
  it('cada filósofo dice qué lleva, qué le falta y a quién espera', () => {
    const estado = mover('izquierdo', 0, 0, 1, 1, 1, 2);
    expect(TODOS.map((quien) => motor.examinar(estado, `filosofo-${quien}`)?.valor)).toEqual([
      'sentado, con el palillo 0',
      'sentado, con los dos palillos',
      'sentado, sin palillos',
      'piensa',
      'piensa',
    ]);
    expect(motor.examinar(estado, 'filosofo-0')).toMatchObject({
      explicacion: 'Ahora necesita el palillo 1, y antes va el 1.',
      relaciones: [
        { tipo: 'posee', hacia: 'palillo-0' },
        { tipo: 'espera', hacia: 'filosofo-1' },
      ],
    });
    expect(['filosofo-1', 'filosofo-3'].map((id) => motor.examinar(estado, id)?.explicacion)).toEqual([
      'Cuando le toque comerá y dejará los dos en la mesa.',
      'Mientras piensa no le hace falta nada.',
    ]);
    expect(motor.examinar(mover('izquierdo', 0), 'filosofo-0')?.explicacion).toBe(
      'Ahora necesita el palillo 0, y puede cogerlo.',
    );
  });

  it('cada palillo dice quién lo tiene y para quién va después', () => {
    const pedido = mover('por-turno', 1, 1, 1, 2, 2);
    expect(motor.examinar(pedido, 'palillo-2')).toMatchObject({
      valor: 'en la mano del 1, y después para el 2',
      explicacion: 'Está a la izquierda del 2 y a la derecha del 1, y solo lo usan ellos dos.',
    });
    expect(motor.examinar(mover('por-turno', 1, 1, 1, 2, 2, 1), 'palillo-2')?.valor).toBe(
      'en la mesa, reservado para el 2',
    );
    expect(motor.examinar(pedido, 'palillo-0')?.valor).toBe('en la mesa');
  });

  it('las sillas que quedan, y por qué hay una menos', () => {
    const sillas = (estado: Estado): string | undefined => motor.examinar(estado, 'sillas')?.valor;
    expect(sillas(mover('izquierdo'))).toBe('5 libres de 5');
    expect(sillas(mover('una-silla-menos', 0, 1, 2))).toBe('1 libre de 4');
    expect(sillas(mover('una-silla-menos', 0, 1, 2, 3))).toBe('ninguna libre');
    expect(motor.examinar(mover('una-silla-menos'), 'sillas')?.explicacion).toBe(
      'Hay cuatro para cinco. Siempre queda alguien de pie y sin palillos, y las esperas no pueden dar la vuelta a la mesa.',
    );
    expect(motor.examinar(mover('izquierdo'), 'sillas')?.explicacion).toBe('Hay una para cada uno.');
  });

  it('quién puede seguir', () => {
    const valor = (estado: Estado): string | undefined => motor.examinar(estado, 'siguen')?.valor;
    expect(valor(mover('izquierdo'))).toBe('los cinco');
    expect(valor(mover('izquierdo', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4))).toBe('nadie');
    expect(valor(mover('numerados', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4))).toBe('el 3');
    const porque = (estado: Estado): string | undefined => motor.examinar(estado, 'siguen')?.explicacion;
    expect(porque(mover('izquierdo'))).toBe('Le toque a quien le toque, podrá hacer algo.');
    expect(porque(mover('numerados', 0, 0, 1, 1, 2, 2, 3, 3, 4, 4))).toBe(
      'Los demás tendrían que esperar si les tocara ahora.',
    );
    expect(['filosofo-5', 'palillo-7', 'nada'].map((id) => motor.examinar(mover('izquierdo'), id))).toEqual([
      ...[null, null, null],
    ]);
  });
});

it('las escenas son tres', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['todos-a-la-vez', 'uno-no-come', 'libre']);
});
