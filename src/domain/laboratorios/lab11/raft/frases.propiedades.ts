/**
 * Lo que se lee, comparado con lo que hay. Cada juicio mira el estado de antes y el de después sin fiarse de lo que
 * dice el suceso, y se prueba con lo que se le ocurra hacer al lector, con reglas quitadas y con discos vacíos.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { configuracion, lider, seguidor } from './_pruebas/apoyo.ts';
import { acciones } from './_pruebas/acciones.ts';
import type { AccionDeRaft } from './acciones.ts';
import { iniciar, letraDe } from './estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';
import { GRUPO, REGLAS, mayoriaDe } from './reglas.ts';
import type { IdServidor, Servidor } from './reglas.ts';
import type { SucesoDeRaft } from './sucesos.ts';

const quien = ({ servidores }: EstadoDeRaft, id: IdServidor): Servidor | undefined =>
  servidores.find((uno) => uno.id === id);

const tiene = ({ registro }: Servidor, orden: number): boolean => registro.some((una) => una.orden === orden);

/** Lo que está mal en la frase de un suceso que ocupa él solo un paso. */
function juzgarSuceso(suceso: SucesoDeRaft, antes: EstadoDeRaft, ahora: EstadoDeRaft): readonly string[] {
  const { texto } = motorDeRaft.narrar(suceso);
  const mal: string[] = [];
  const exigir = (cierto: boolean, que: string): void => {
    if (!cierto) mal.push(`${que}: ${texto}`);
  };
  for (const era of antes.servidores) {
    const es = quien(ahora, era.id);
    if (es?.encendido !== true) continue;
    const suNombre = era.id.toUpperCase();
    if (era.papel === 'candidato' && es.papel === 'seguidor') {
      exigir(/retiran? su candidatura/u.test(texto), `${suNombre} deja de ser candidato y no se dice`);
    }
    if (era.papel === 'lider' && es.papel !== 'lider') {
      exigir(/dejan? de (?:ser líder|serlo)/u.test(texto), `${suNombre} deja de ser líder y no se dice`);
    }
    if (es.papel === 'lider' && era.papel !== 'lider') {
      exigir(texto.includes('líder'), `${suNombre} gana y no se dice`);
    }
  }
  const contesta = /contesta (?:al cliente|a quien)/u.test(texto);
  const ganaron = ahora.historia.contestadas.length > antes.historia.contestadas.length;
  if (suceso.tipo === 'llega' || suceso.tipo === 'copia') {
    exigir(contesta === ganaron, 'contestar y decirlo no coinciden');
  }
  if (suceso.tipo === 'late' || suceso.tipo === 'se-presenta') {
    const mandados = [...suceso.mensajes, ...suceso.noLlegan].map(({ a }) => a);
    if (suceso.tipo === 'late' || !suceso.gana) {
      exigir(mandados.length === antes.servidores.length - 1, 'sabe a quién no le va a llegar');
    }
  }
  if (suceso.tipo !== 'llega') return mal;
  const { mensaje, efecto } = suceso;
  const [era, es] = [quien(antes, mensaje.a), quien(ahora, mensaje.a)];
  if (era === undefined || es === undefined) return mal;
  const siguiente = ({ cuentas }: Servidor): number =>
    cuentas.find(({ id }) => id === mensaje.de)?.siguiente ?? 0;
  if (texto.includes('retrocede y')) exigir(siguiente(es) < siguiente(era), 'no retrocede');
  if (texto.includes('no hace caso'))
    exigir(es === era || efecto.tipo !== 'desoye-el-rechazo', 'sí hace caso');
  if (texto.includes('recibe el latido')) {
    exigir(mensaje.carga.tipo === 'entradas' && mensaje.carga.entradas.length === 0, 'no era un latido');
  }
  if (es.mandato !== era.mandato) {
    exigir(texto.includes(`mandato ${es.mandato}`), 'cambia de mandato y no se dice');
  }
  return mal;
}

/** Lo que está mal en las fichas de un instante. */
function juzgarFichas(estado: EstadoDeRaft): readonly string[] {
  const mal: string[] = [];
  const mayoria = mayoriaDe(estado.servidores.length);
  const leer = (id: string): string => motorDeRaft.examinar(estado, id)?.explicacion ?? '';
  const cliente = leer('cliente');
  const { contestadas } = estado.historia;
  if (cliente.includes('pase lo que pase')) {
    for (const orden of contestadas) {
      const copias = estado.servidores.filter((servidor) => tiene(servidor, orden)).length;
      if (copias < mayoria) mal.push(`${letraDe(orden)} tiene ${copias} copias: ${cliente}`);
    }
  }
  for (const orden of contestadas) {
    if (!cliente.includes(letraDe(orden))) mal.push(`no se nombra ${letraDe(orden)}: ${cliente}`);
  }
  const contradichas = estado.servidores.flatMap(({ letrero }, orden) =>
    estado.servidores
      .slice(orden + 1)
      .flatMap((otro) => letrero.filter((letra, i) => (otro.letrero[i] ?? letra) !== letra)),
  );
  if (contradichas.length > 0 && !cliente.includes('solo puede quedar una')) {
    mal.push(`dos letreros se contradicen: ${cliente}`);
  }
  for (const { id, cuentas, registro, letrero } of estado.servidores) {
    for (const { id: otro, siguiente, coincide } of cuentas) {
      const ficha = leer(`${id}-cuenta-${otro}`);
      const suyo = quien(estado, otro)?.registro ?? [];
      const todo = registro.every(({ orden }, i) => suyo[i]?.orden === orden);
      const retrocederia = siguiente > coincide + 1;
      if (
        (ficha.includes('tiene todo el registro') && !todo) ||
        (ficha.includes('una posición menos') && !retrocederia) ||
        (ficha.includes('no retrocede') && retrocederia)
      ) {
        mal.push(`${id} y ${otro}: ${ficha}`);
      }
    }
    registro.forEach(({ orden }, i) => {
      const ficha = leer(`${id}-entrada-${i + 1}`);
      if (ficha.includes('ya la ha aplicado') && letrero[i] !== orden) mal.push(`${id}, ${i + 1}: ${ficha}`);
    });
  }
  return mal;
}

const conVarios = (cambios: Partial<ConfiguracionDeRaft>): ConfiguracionDeRaft =>
  configuracion({ servidores: [lider('s1'), ...GRUPO.slice(1).map((id) => seguidor(id))], ...cambios });

/** Con más peso para lo que hace avanzar la historia: que lleguen mensajes, que pidan los clientes. */
const paso = fc.oneof(
  { weight: 1, arbitrary: acciones },
  { weight: 3, arbitrary: fc.nat().map((cual) => ({ tipo: 'la-que-toque', cual }) as const) },
);
type Paso = AccionDeRaft | { readonly tipo: 'la-que-toque'; readonly cual: number };

function concretar(estado: EstadoDeRaft, que: Paso): AccionDeRaft {
  if (que.tipo !== 'la-que-toque') return que;
  const jefe = estado.servidores.find(({ papel }) => papel === 'lider')?.id;
  const posibles: readonly AccionDeRaft[] = [
    ...(motorDeRaft.alternativas?.(estado) ?? []),
    ...(jefe === undefined
      ? []
      : ([
          { tipo: 'pedir', servidor: jefe },
          { tipo: 'adelantar', servidor: jefe },
        ] as const)),
  ];
  return posibles[que.cual % Math.max(1, posibles.length)] ?? { tipo: 'reparar-todo' };
}

test.prop(
  [
    fc.constantFrom('mensaje', 'ronda', 'reloj'),
    fc.constantFrom(3, 5),
    fc.subarray([...REGLAS], { maxLength: 2 }),
    fc.array(paso, { minLength: 10, maxLength: 60 }),
  ],
  { numRuns: 120 },
)('lo que se lee es lo que ha pasado', (grano, cuantos, quitadas, pasos) => {
  const todos = conVarios({ grano, quitadas, topes: { mandato: 9, ordenes: 9, reinicios: 0 } });
  let estado = iniciar({ ...todos, servidores: todos.servidores.slice(0, cuantos) });
  for (const que of pasos) {
    const transicion = motorDeRaft.reducir(estado, concretar(estado, que));
    const textos = transicion.sucesos.map((suceso) => motorDeRaft.narrar(suceso).texto);
    expect(textos.filter((texto) => /posición 0|undefined|NaN/u.test(texto))).toEqual([]);
    const [suceso] = transicion.sucesos;
    // Con reloj, un paso puede juntar varios sucesos, y no se sabe cuál cambió qué.
    if (grano !== 'reloj' && suceso !== undefined && transicion.sucesos.length === 1) {
      expect(juzgarSuceso(suceso, estado, transicion.estado)).toEqual([]);
    }
    ({ estado } = transicion);
    expect(juzgarFichas(estado)).toEqual([]);
  }
});
