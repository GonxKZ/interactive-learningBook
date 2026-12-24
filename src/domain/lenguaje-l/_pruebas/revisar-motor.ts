/**
 * Lo que el libro exige a cualquier motor, comprobado en cada estado de una historia. Recoge lo que pide el
 * arnés de mesas del laboratorio para poder probar los motores de L antes de que tengan una mesa.
 */
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { TIPOS_DE_RELACION } from '../../anatomia/relacion.ts';
import { analizarMarcado } from '../../texto/marcado.ts';
import type { MotorDeL } from '../guion.ts';

const ID = /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/u;

function malEscrito(texto: string): boolean {
  const { errores, fragmentos } = analizarMarcado(texto);
  const enProsa = fragmentos.map((f) => (f.clase === 'codigo' ? '' : (f.texto ?? ''))).join('');
  return (
    texto.trim() === '' ||
    errores.length > 0 ||
    /undefined|NaN|Infinity|\[object/u.test(enProsa) ||
    /(?:^|\s)(?:a|de) el\s/iu.test(enProsa)
  );
}

function defectosDePieza(pieza: PiezaViva, examinar: (id: string) => PiezaViva | null): readonly string[] {
  const { id, nombre, valor, explicacion, padre, partes, relaciones } = pieza;
  const defectos: string[] = [];
  if (!ID.test(id)) defectos.push(`${id}: el identificador no vale`);
  for (const [cual, texto] of Object.entries({ nombre, valor, explicacion })) {
    if (malEscrito(texto)) defectos.push(`${id}: ${cual} mal escrito: ${texto}`);
  }
  if (padre !== null && examinar(padre)?.partes.includes(id) !== true)
    defectos.push(`${id}: su padre no lo tiene`);
  for (const parte of partes) {
    if (examinar(parte)?.padre !== id) defectos.push(`${id}: su parte ${parte} no dice que él es su padre`);
  }
  for (const { tipo, hacia, explicacion: porque } of relaciones) {
    if (!TIPOS_DE_RELACION.includes(tipo) || examinar(hacia) === null)
      defectos.push(`${id}: ${tipo} a ${hacia}`);
    if (malEscrito(porque)) defectos.push(`${id}: relación mal escrita: ${porque}`);
  }
  return defectos;
}

export interface Historia<Estado> {
  readonly estados: readonly Estado[];
  /** Lo que se anuncia y lo que se cuenta en cada paso. */
  readonly relato: readonly string[];
  readonly defectos: readonly string[];
}

/** Recorre una historia entera con la acción que elija `elegir` y anota todo lo que incumpla el contrato. */
export function revisarMotor<Configuracion, Estado, Accion, Suceso>(
  motor: MotorDeL<Configuracion, Estado, Accion, Suceso>,
  configuracion: Configuracion,
  elegir: (paso: number, siguiente: Accion) => Accion = (_, siguiente) => siguiente,
): Historia<Estado> {
  const defectos: string[] = [];
  const relato: string[] = [];
  let estado = motor.iniciar(configuracion);
  const estados = [estado];
  const mirar = (): void => {
    for (const { nombre, seCumple } of motor.invariantes)
      if (!seCumple(estado)) defectos.push(`no se cumple: ${nombre}`);
    const pendientes = Array.from(motor.piezas(estado));
    if (new Set(pendientes).size !== pendientes.length) defectos.push('hay piezas repetidas');
    const examinar = (id: string): PiezaViva | null => motor.examinar(estado, id);
    for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
      const pieza = examinar(id);
      if (pieza === null) defectos.push(`${id}: está en la lista y no existe`);
      else {
        defectos.push(...defectosDePieza(pieza, examinar));
        pendientes.push(...pieza.partes);
      }
    }
    if (examinar('no-existe') !== null || examinar('error-9999') !== null)
      defectos.push('examina lo que no hay');
  };
  mirar();
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const elegida = elegir(estados.length - 1, accion);
    const anuncio = motor.describir(elegida, estado);
    if (malEscrito(anuncio) || anuncio.endsWith('.')) defectos.push(`anuncio mal escrito: ${anuncio}`);
    const { estado: nuevo, sucesos } = motor.reducir(estado, elegida);
    if (sucesos.length === 0) defectos.push('un paso no cuenta nada');
    const contado = sucesos.map((suceso) => motor.narrar(suceso).texto);
    for (const texto of contado) if (malEscrito(texto)) defectos.push(`narración mal escrita: ${texto}`);
    relato.push(`${anuncio}\n  ${contado.join('\n  ')}`);
    estado = nuevo;
    estados.push(estado);
    mirar();
  }
  return { estados, relato, defectos };
}

/** Todas las piezas de un estado, con sus partes debajo, para leerlas de un vistazo. */
export function escribirPiezas<Configuracion, Estado, Accion, Suceso>(
  { piezas, examinar }: MotorDeL<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): string {
  const escribir = (id: string, sangria: string): string => {
    const pieza = examinar(estado, id);
    if (pieza === null) return `${sangria}${id}: no existe`;
    const { nombre, valor, explicacion, cifras = [], relaciones, partes } = pieza;
    return [
      `${sangria}${id}: ${nombre} = ${valor}`,
      `${sangria}  ${explicacion}`,
      ...cifras.map(
        (c) => `${sangria}  [${c.nombre}: ${c.valor}${c.matiz === undefined ? '' : ` ${c.matiz}`}]`,
      ),
      ...relaciones.map((r) => `${sangria}  ${r.tipo} -> ${r.hacia}: ${r.explicacion}`),
      ...partes.map((parte) => escribir(parte, `${sangria}    `)),
    ].join('\n');
  };
  return piezas(estado)
    .map((id) => escribir(id, ''))
    .join('\n');
}
