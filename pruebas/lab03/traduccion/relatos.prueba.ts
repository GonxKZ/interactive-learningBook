/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/`. */
import { describe, expect, it } from 'vitest';
import {
  ARQUITECTURAS,
  IDS_DE_ARQUITECTURA,
  type Clase,
  type Modo,
} from '#dominio/laboratorios/lab03/traduccion/arquitecturas.ts';
import { recorrer } from '#dominio/laboratorios/lab03/traduccion/consultas.ts';
import { mesaDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/mesa.ts';
import { montar } from '#dominio/laboratorios/lab03/traduccion/montar.ts';
import {
  configurar,
  type AccionDeTraduccion,
  type EstadoDeTraduccion,
} from '#dominio/laboratorios/lab03/traduccion/motor.ts';
import { contarEscena, contarPaso, contarPieza, contarPiezas } from '../relato.ts';

const { motor, escenarios } = mesaDeTraduccion;

describe('las escenas', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))('%s', async (id, escena) => {
    await expect(contarEscena(mesaDeTraduccion, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
  });
});

/** Cumple las acciones seguidas y cuenta cada una. */
function cumplir(
  inicio: EstadoDeTraduccion,
  acciones: readonly AccionDeTraduccion[],
): { readonly estado: EstadoDeTraduccion; readonly texto: string } {
  let estado = inicio;
  const pasos = acciones.map((accion) => {
    const contado = contarPaso(motor, estado, accion);
    ({ estado } = contado);
    return contado.texto;
  });
  return { estado, texto: pasos.join('\n') };
}

const X = 0x12_3456_7678n;
const acceder = (direccion: bigint, clase: Clase = 'leer', modo: Modo = 'usuario') =>
  ({ tipo: 'mandar', orden: { tipo: 'acceder', nucleo: 0, direccion, clase, modo } }) as const;

describe.each(IDS_DE_ARQUITECTURA)('en %s', (id) => {
  const paginas = [
    { direccion: X, marco: 0xabc, contenido: 'x = 42' },
    { direccion: X + 0x1000n, marco: 0xabd, contenido: 'solo para leer', escribir: false },
    { direccion: X + 0x2000n, marco: 0xabe, contenido: 'del sistema operativo', usuario: false },
    { direccion: X + 0x3000n, marco: 0xabf, contenido: 'código', ejecutar: true, escribir: false },
    { direccion: 0x20_0000_0000n, marco: 0x4_0000, contenido: 'página de 1 GiB', bits: 30 },
  ] as const;
  const inicio = motor.iniciar(
    configurar({
      ...montar(id, [{ nombre: 'A', identificador: 7, paginas }]),
      nucleos: ['A'],
      guion: [],
    }),
  );

  it('cada acceso permitido y cada excepción', async () => {
    const enteros = [
      acceder(X),
      acceder(X, 'escribir'),
      acceder(X, 'ejecutar'),
      acceder(X + 0x1000n, 'escribir'),
      acceder(X + 0x2000n),
      acceder(X + 0x2000n, 'leer', 'supervisor'),
      acceder(X + 0x2000n, 'escribir', 'supervisor'),
      acceder(X + 0x3000n, 'ejecutar'),
      acceder(X + 0x3000n, 'escribir', 'supervisor'),
      acceder(X + 0x8000n),
      acceder(X + 0x10_0000_0000n, 'ejecutar'),
      acceder(1n << 60n),
      acceder(0x20_1234_5678n),
    ].flatMap((accion): readonly AccionDeTraduccion[] => [accion, { tipo: 'orden-entera', nucleo: 0 }]);
    const { estado, texto } = cumplir(inicio, enteros);
    await expect(`${texto}\n\n${contarPiezas(motor, estado)}\n`).toMatchFileSnapshot(
      `relatos/excepciones-en-${id}.txt`,
    );
  });

  it('cada bit de las líneas, encendido y apagado', async () => {
    const camino = recorrer(inicio, 'A', X).leidas;
    const relatos = [camino.at(-2), camino.at(-1)].flatMap((leida) => {
      if (leida === undefined) return [];
      const { marco, linea } = leida;
      const pieza = `tabla-${marco.toString(16)}/linea-${linea}`;
      const contarLinea = (estado: EstadoDeTraduccion, soloLosNuevos: ReadonlySet<string>) => {
        const vista = motor.examinar(estado, pieza);
        const bits = (vista?.partes ?? []).flatMap((parte) => motor.examinar(estado, parte) ?? []);
        const contados = bits.map(contarPieza).filter((texto) => !soloLosNuevos.has(texto));
        return { texto: [vista?.valor ?? '', ...contados].join('\n'), contados };
      };
      const antes = contarLinea(inicio, new Set());
      const cambiados = Array.from({ length: 64 }, (_, bit) => {
        const cambio = { tipo: 'cambiar-bit-de-linea', marco, linea, bit } as const;
        const { estado } = cumplir(inicio, [cambio, acceder(X, 'escribir')]);
        const fin =
          cumplir(estado, [{ tipo: 'orden-entera', nucleo: 0 }])
            .texto.split('\n')
            .at(-1) ?? '';
        return `Si cambia el bit ${bit}: ${contarLinea(estado, new Set(antes.contados)).texto}\n${fin}`;
      });
      return [`${pieza}: ${antes.texto}`, ...cambiados];
    });
    await expect(`${relatos.join('\n\n')}\n`).toMatchFileSnapshot(`relatos/bits-de-${id}.txt`);
  });

  it('la dirección, según el trozo en el que se cambia un bit', async () => {
    const alto = ARQUITECTURAS[id].bitsVirtuales;
    const { texto, estado } = cumplir(
      motor.iniciar({ ...inicio.configuracion, guion: [] }),
      [0, 12, 21, 30, alto - 1, alto, 63, -1, 64].map((bit) => ({ tipo: 'cambiar-bit', bit }) as const),
    );
    const trozos = motor.examinar(estado, 'direccion')?.partes ?? [];
    const contados = ['direccion', ...trozos].flatMap((parte) => motor.examinar(estado, parte) ?? []);
    await expect(`${[texto, ...contados.map(contarPieza)].join('\n')}\n`).toMatchFileSnapshot(
      `relatos/direccion-en-${id}.txt`,
    );
  });
});

it('lo que hace el lector, y lo que no procede', async () => {
  const deA = [
    { direccion: X, marco: 0xabc, contenido: 'x = 42' },
    { direccion: X + 0x1000n, marco: 0xabd, contenido: 'y = 7' },
  ];
  const deB = [{ direccion: X, marco: 0x5de, contenido: 'x de B' }];
  const inicio = motor.iniciar(
    configurar({
      ...montar('x86-64', [
        { nombre: 'A', identificador: 1, paginas: deA },
        { nombre: 'B', identificador: 2, paginas: deB },
      ]),
      nucleos: ['A', 'A', 'A'],
      guion: [
        { ...acceder(X).orden, nucleo: 1 },
        { ...acceder(X).orden, nucleo: 2 },
      ],
    }),
  );
  const paso = (nucleo: number) => ({ tipo: 'paso', nucleo }) as const;
  const entera = (nucleo: number) => ({ tipo: 'orden-entera', nucleo }) as const;
  const atender = (nucleo: number) => ({ tipo: 'atender-aviso', nucleo }) as const;
  const cambiar = (nucleo: number, proceso: string) =>
    ({ tipo: 'mandar', orden: { tipo: 'cambiar-de-proceso', nucleo, proceso } }) as const;
  const quitar = (direccion: bigint) =>
    ({ tipo: 'mandar', orden: { tipo: 'quitar', nucleo: 0, direccion } }) as const;
  const dar = (direccion: bigint, marco: number, proceso = 'B') =>
    ({
      tipo: 'mandar',
      orden: { tipo: 'dar', nucleo: 0, proceso, direccion, marco, contenido: 'nuevo' },
    }) as const;
  const { estado, texto } = cumplir(inicio, [
    paso(9),
    paso(0),
    entera(1),
    entera(2),
    atender(0),
    cambiar(0, 'A'),
    cambiar(0, 'Z'),
    quitar(X + 0x9000n),
    dar(X + 0x5000n, 0xabd),
    dar(X, 0xfff),
    dar(0x7000_0000_0000n, 0xfff),
    dar(X + 0x5000n, 0xfff, 'Z'),
    { tipo: 'cambiar-bit-de-linea', marco: 0x9999, linea: 0, bit: 0 },
    { tipo: 'cambiar-bit-de-linea', marco: 0x1000, linea: 0, bit: 64 },
    { tipo: 'escribir-direccion', direccion: 1n << 64n },
    { tipo: 'escribir-direccion', direccion: X + 0x1000n },
    quitar(X),
    paso(0),
    quitar(X),
    paso(0),
    paso(0),
    paso(0),
    atender(1),
    paso(0),
    entera(2),
    atender(2),
    paso(0),
    dar(X + 0x5000n, 0xabc),
    acceder(X + 0x1000n),
    entera(0),
    cambiar(0, 'B'),
    { tipo: 'mandar', orden: { tipo: 'vaciar', nucleo: 0 } },
    { tipo: 'mandar', orden: { tipo: 'vaciar', nucleo: 0 } },
    acceder(X + 0x5000n, 'escribir'),
    paso(0),
    paso(0),
    entera(0),
    entera(1),
  ]);
  await expect(`${texto}\n\n${contarPiezas(motor, estado)}\n`).toMatchFileSnapshot(
    'relatos/acciones-del-lector.txt',
  );
});
