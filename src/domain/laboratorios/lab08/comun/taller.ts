/**
 * Convierte una estructura de este laboratorio en el motor de una mesa.
 *
 * La mesa pone la estructura, cómo se cuentan sus pasos y cómo es por dentro. El motor que sale de aquí
 * sigue el contrato de `nucleo/motor.ts` y añade lo que comparten todas: la operación en marcha, las
 * cuentas, la memoria línea a línea y la caché.
 */
import type { IdMotor, IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Narracion, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cacheEntera, iniciarMarcha, quedaAlgo, reducirMarcha } from './marcha.ts';
import type { Accion, Estructura, Marcha, PasoMedido, Suceso } from './marcha.ts';
import type { Cuentas } from './memoria.ts';
import { PIEZAS_COMUNES, examinarComun, piezaDeLinea } from './piezas.ts';
import type { Suelo } from './piezas.ts';
import { conMayuscula, conMinuscula, cuantas, enumerar, hex } from './texto.ts';

/** Cómo se cuentan las operaciones y los pasos de una estructura. */
export interface Relato<Operacion, Paso, Resultado> {
  /** La operación en infinitivo y minúscula: «meter el 5». */
  readonly nombrar: (operacion: Operacion) => string;
  /** Lo que hace un paso, antes de darlo: «Lee `disperso[5]`». */
  readonly rotular: (paso: Paso) => string;
  /** Lo que ha hecho un paso, con las piezas que toca. */
  readonly contar: (paso: Paso) => Narracion;
  /** Cómo ha acabado una operación, en una frase: «El 5 ya estaba.». */
  readonly resolver: (operacion: Operacion, resultado: Resultado) => string;
}

/** Las piezas propias de la estructura, sin las comunes. */
export interface Anatomia<Datos, Operacion, Paso, Resultado> extends Suelo<
  Datos,
  Operacion,
  Paso,
  Resultado
> {
  readonly piezas: (marcha: Marcha<Datos, Operacion, Paso, Resultado>) => readonly IdPieza[];
  readonly examinar: (marcha: Marcha<Datos, Operacion, Paso, Resultado>, id: IdPieza) => PiezaViva | null;
}

export interface Taller<Configuracion, Datos, Operacion, Paso extends PasoMedido, Resultado> {
  readonly id: IdMotor;
  readonly estructura: Estructura<Configuracion, Datos, Operacion, Paso, Resultado>;
  readonly relato: Relato<Operacion, Paso, Resultado>;
  readonly anatomia: Anatomia<Datos, Operacion, Paso, Resultado>;
  readonly invariantes: readonly Invariante<Marcha<Datos, Operacion, Paso, Resultado>>[];
}

export type MotorDeTaller<Configuracion, Datos, Operacion, Paso, Resultado> = Motor<
  Configuracion,
  Marcha<Datos, Operacion, Paso, Resultado>,
  Accion<Operacion>,
  Suceso<Operacion, Paso, Resultado>
>;

function describirAccion<Configuracion, Datos, Operacion, Paso extends PasoMedido, Resultado>(
  { estructura, relato }: Taller<Configuracion, Datos, Operacion, Paso, Resultado>,
  accion: Accion<Operacion>,
  { datos, enCurso, pendientes }: Marcha<Datos, Operacion, Paso, Resultado>,
): string {
  const [primera] = pendientes;
  switch (accion.tipo) {
    case 'paso': {
      if (enCurso !== null) {
        const [paso] = enCurso.quedan;
        return paso === undefined ? 'Da por hecha la operación' : relato.rotular(paso);
      }
      if (primera === undefined) return 'No queda ninguna operación';
      const nombre = conMayuscula(relato.nombrar(primera));
      if (estructura.motivo(datos, primera) !== null) return nombre;
      const [paso] = estructura.planear(datos, primera).pasos;
      return paso === undefined ? nombre : `${nombre}: ${conMinuscula(relato.rotular(paso))}`;
    }
    case 'terminar':
      if (enCurso !== null) return `Termina de ${relato.nombrar(enCurso.operacion)}`;
      return primera === undefined
        ? 'No queda ninguna operación'
        : `${conMayuscula(relato.nombrar(primera))} de una vez`;
    case 'pedir':
      return `Pide ${relato.nombrar(accion.operacion)}`;
    case 'enfriar':
      return 'Otro programa ocupa la caché';
  }
}

/** De dónde salieron las líneas de una operación, para acabar la frase que las cuenta. */
function deDonde({ lineas, fallos }: Cuentas): string {
  if (lineas === 0) return '';
  if (fallos > 0) return `, con ${cuantas(fallos, 'fallo', 'fallos')} de caché`;
  return lineas === 1 ? ' que ya estaba en la caché' : ' que ya estaban en la caché';
}

function narrarSuceso<Operacion, Paso, Resultado>(
  { nombrar, contar, resolver }: Relato<Operacion, Paso, Resultado>,
  suceso: Suceso<Operacion, Paso, Resultado>,
): Narracion {
  switch (suceso.tipo) {
    case 'empieza':
      return { texto: `Toca ${nombrar(suceso.operacion)}.`, piezas: ['operacion'] };
    case 'paso': {
      const { paso, sinCambio } = suceso;
      const narracion = contar(paso);
      if (sinCambio === undefined) return narracion;
      return { ...narracion, piezas: narracion.piezas?.filter((pieza) => !sinCambio.includes(pieza)) ?? [] };
    }
    case 'trae': {
      const { lineas } = suceso;
      const direcciones = enumerar(lineas.map((linea) => hex(linea)));
      return {
        texto:
          lineas.length === 1
            ? `La línea ${direcciones} no estaba en la caché y llega de la memoria.`
            : `Las líneas ${direcciones} no estaban en la caché y llegan de la memoria.`,
        piezas: lineas.map(piezaDeLinea),
      };
    }
    case 'termina': {
      const { operacion, resultado, cuentas } = suceso;
      return {
        texto:
          `${resolver(operacion, resultado)} Ha costado ` +
          `${cuantas(cuentas.comparaciones, 'comparación', 'comparaciones')}, ` +
          `${cuantas(cuentas.saltos, 'salto de puntero', 'saltos de puntero')} y ` +
          `${cuantas(cuentas.lineas, 'línea', 'líneas')}${deDonde(cuentas)}.`,
        piezas: ['operacion'],
      };
    }
    case 'rechaza':
      return { texto: `No se puede ${nombrar(suceso.operacion)}. ${suceso.motivo}` };
    case 'pide':
      return { texto: `Queda la primera de la lista: ${nombrar(suceso.operacion)}.`, piezas: ['operacion'] };
    case 'enfria':
      return {
        texto: `Otro programa llena la caché con sus datos y echa ${cuantas(suceso.lineas, 'línea', 'líneas')}. Lo que se vuelva a usar habrá que traerlo otra vez.`,
        piezas: ['cache'],
      };
    case 'ya-fria':
      return { texto: 'La caché ya no guardaba ninguna línea de esta estructura.' };
    case 'nada':
      return { texto: 'La lista de operaciones está vacía. Pide una para seguir.' };
  }
}

function examinarOperacion<Datos, Operacion, Paso, Resultado>(
  { nombrar, resolver }: Relato<Operacion, Paso, Resultado>,
  { enCurso, pendientes, terminadas }: Marcha<Datos, Operacion, Paso, Resultado>,
): PiezaViva {
  const ultima = terminadas.at(-1);
  const [siguiente] = pendientes;
  const valor =
    enCurso !== null
      ? `${conMayuscula(nombrar(enCurso.operacion))}, paso ${enCurso.dados} de ${enCurso.dados + enCurso.quedan.length}`
      : ultima !== undefined
        ? `${conMayuscula(nombrar(ultima.operacion))}, terminada`
        : 'Ninguna todavía';
  const detras =
    siguiente === undefined ? 'No hay ninguna esperando.' : `Después toca ${nombrar(siguiente)}.`;
  const explicacion =
    enCurso !== null || ultima === undefined
      ? detras
      : `${resolver(ultima.operacion, ultima.resultado)} ${detras}`;
  return {
    id: 'operacion',
    padre: null,
    nombre: 'La operación',
    valor,
    explicacion,
    cifras: [
      { nombre: 'Terminadas', valor: String(terminadas.length), categoria: 'ilustracion' },
      { nombre: 'En la lista', valor: String(pendientes.length), categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones: [],
  };
}

export function crearMotor<Configuracion, Datos, Operacion, Paso extends PasoMedido, Resultado>(
  taller: Taller<Configuracion, Datos, Operacion, Paso, Resultado>,
): MotorDeTaller<Configuracion, Datos, Operacion, Paso, Resultado> {
  const { id, estructura, relato, anatomia, invariantes } = taller;
  type EstaMarcha = Marcha<Datos, Operacion, Paso, Resultado>;
  type EsteSuceso = Suceso<Operacion, Paso, Resultado>;

  const examinar = (marcha: EstaMarcha, pieza: IdPieza): PiezaViva | null =>
    pieza === 'operacion'
      ? examinarOperacion(relato, marcha)
      : (examinarComun(anatomia, marcha, pieza) ?? anatomia.examinar(marcha, pieza));

  /**
   * Aparta las piezas que un paso cambia y otro deja como estaban: la tabla que se pide y se devuelve, o la
   * clave que se muda y acaba en la misma casilla. Quien termina la operación de una vez no ve que les pase nada.
   */
  const apartar = (antes: EstaMarcha, despues: EstaMarcha, suceso: EsteSuceso): EsteSuceso => {
    if (suceso.tipo !== 'paso') return suceso;
    const sinCambio = (relato.contar(suceso.paso).piezas ?? []).filter(
      (pieza) => !haCambiado(examinar(antes, pieza), examinar(despues, pieza)),
    );
    return sinCambio.length === 0 ? suceso : { ...suceso, sinCambio };
  };

  return {
    id,
    iniciar: (configuracion) => iniciarMarcha(estructura, configuracion),
    reducir: (marcha, accion) => {
      const transicion = reducirMarcha(estructura, marcha, accion);
      // Paso a paso no se aparta nada: citar ahí una pieza que no cambia es un error del relato.
      if (accion.tipo !== 'terminar') return transicion;
      const { estado, sucesos } = transicion;
      return { estado, sucesos: sucesos.map((suceso) => apartar(marcha, estado, suceso)) };
    },
    siguiente: (marcha) => (quedaAlgo(marcha) ? { tipo: 'paso' } : null),
    describir: (accion, marcha) => describirAccion(taller, accion, marcha),
    // Dos historias se comparan cuando han traído las mismas líneas: es lo que tarda.
    reloj: {
      momento: ({ traidas }) => traidas,
      describir: (momento) => cuantas(momento, 'línea traída', 'líneas traídas'),
    },
    narrar: (suceso) => narrarSuceso(relato, suceso),
    piezas: (marcha) => ['operacion', ...anatomia.piezas(marcha), ...PIEZAS_COMUNES],
    examinar,
    invariantes: [
      ...invariantes,
      {
        nombre: 'cada conjunto de la caché sabe en qué orden se han usado sus líneas y no repite ninguna',
        seCumple: ({ cache }) => cacheEntera(cache),
      },
    ],
  };
}

/** Un invariante que solo se mira cuando no hay ninguna operación a medias. */
export const enReposo =
  <Datos, Operacion, Paso, Resultado>(
    seCumple: (marcha: Marcha<Datos, Operacion, Paso, Resultado>) => boolean,
  ) =>
  (marcha: Marcha<Datos, Operacion, Paso, Resultado>): boolean =>
    marcha.enCurso !== null || seCumple(marcha);
