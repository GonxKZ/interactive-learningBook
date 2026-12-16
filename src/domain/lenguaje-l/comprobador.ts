/**
 * Comprobador de tipos estático de L y su motor paso a paso (`ins-comprobador-de-tipos-de-l`).
 *
 * Comprueba todas las reglas de la sección 4: sin conversiones implícitas, `var` solo datos,
 * nominalidad de estructuras sin recursión, resolución de sobrecargas en compilación, firma de
 * `regla` y retorno en todos los caminos.
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import type {
  Bloque,
  Declaracion,
  DeclaracionEstructura,
  Expresion,
  ExpresionLlamada,
  Parametro,
  Programa,
  Sentencia,
  TipoSintactico,
} from './ast.ts';
import { formatearPosicion, type ErrorDeL, type Tramo } from './posicion.ts';
import { resolverPrograma, type ResultadoResolucion } from './resolutor.ts';
import { analizarCodigo } from './sintactico.ts';
import {
  ID_ESTRUCTURA_PARTICULA,
  NATIVAS_SIMPLES,
  TIPO_BOOL,
  TIPO_ENT,
  TIPO_ERROR,
  TIPO_NADA,
  TIPO_NUM,
  TIPO_PARTICULA,
  TIPO_TEXTO,
  TIPOS_DE_NATIVAS_SIMPLES,
  TIPOS_PRIMITIVOS,
  contieneFuncion,
  esTipoComparable,
  esTipoNumerico,
  esTipoPrimitivo,
  formatearTipo,
  tiposCompatibles,
  tiposDeLIguales,
  type CampoDeTipo,
  type IdNativaResuelta,
  type NombreNativaSimple,
  type NombreNativaSobrecargada,
  type TipoDeEstructura,
  type TipoDeL,
} from './tipos.ts';

export interface JuicioDeTipo {
  readonly regla: string;
  readonly tipo: string;
  readonly premisas: string;
  readonly tramo: Tramo;
  readonly esError: boolean;
}

export interface ResultadoTipos {
  readonly tiposPorNodo: ReadonlyMap<number, TipoDeL>;
  readonly tiposPorSimbolo: ReadonlyMap<number, TipoDeL>;
  readonly estructuras: ReadonlyMap<string, TipoDeEstructura>;
  readonly estructurasPorId: ReadonlyMap<number, TipoDeEstructura>;
  readonly nativasPorLlamada: ReadonlyMap<number, IdNativaResuelta>;
  readonly errores: readonly ErrorDeL[];
  readonly juicios: readonly JuicioDeTipo[];
}

const NATIVA_SIMPLE_POR_NOMBRE: ReadonlyMap<string, NombreNativaSimple> = new Map(
  NATIVAS_SIMPLES.map((n) => [n, n]),
);

function sentenciaDevuelveSiempre(sent: Sentencia): boolean {
  switch (sent.clase) {
    case 'devuelve':
      return true;
    case 'si':
      if (sent.sino === null) return false;
      if (!bloqueDevuelveSiempre(sent.entonces)) return false;
      return sent.sino.clase === 'bloque'
        ? bloqueDevuelveSiempre(sent.sino)
        : sentenciaDevuelveSiempre(sent.sino);
    case 'ligadura':
    case 'asignacion':
    case 'para':
    case 'expresion':
      return false;
  }
}

export function bloqueDevuelveSiempre(bloque: Bloque): boolean {
  return bloque.sentencias.some(sentenciaDevuelveSiempre);
}

class Comprobador {
  private readonly res: ResultadoResolucion;
  private readonly tiposPorNodo = new Map<number, TipoDeL>();
  private readonly tiposPorSimbolo = new Map<number, TipoDeL>();
  private readonly estructuras = new Map<string, TipoDeEstructura>();
  private readonly estructurasPorId = new Map<number, TipoDeEstructura>();
  private readonly nativasPorLlamada = new Map<number, IdNativaResuelta>();
  private readonly errores: ErrorDeL[] = [];
  private readonly juicios: JuicioDeTipo[] = [];
  private siguienteIdEstructura = 1;

  constructor(res: ResultadoResolucion) {
    this.res = res;
    this.estructuras.set(TIPO_PARTICULA.nombre, TIPO_PARTICULA);
    this.estructurasPorId.set(TIPO_PARTICULA.idEstructura, TIPO_PARTICULA);

    const idRadio = res.simbolosPredefinidos.get('RADIO');
    if (idRadio !== undefined) this.tiposPorSimbolo.set(idRadio, TIPO_NUM);
    const idLado = res.simbolosPredefinidos.get('LADO');
    if (idLado !== undefined) this.tiposPorSimbolo.set(idLado, TIPO_NUM);
    for (const nativa of NATIVAS_SIMPLES) {
      const id = res.simbolosPredefinidos.get(nativa);
      if (id !== undefined) this.tiposPorSimbolo.set(id, TIPOS_DE_NATIVAS_SIMPLES[nativa]);
    }
  }

  private error(codigo: string, mensaje: string, motivo: string, sugerencia: string, tramo: Tramo): void {
    this.errores.push({ etapa: 'tipos', codigo, mensaje, motivo, sugerencia, tramo });
    this.juicios.push({
      regla: codigo,
      tipo: '<error>',
      premisas: mensaje,
      tramo,
      esError: true,
    });
  }

  private anotar(nodoId: number, regla: string, tipo: TipoDeL, premisas: string, tramo: Tramo): TipoDeL {
    this.tiposPorNodo.set(nodoId, tipo);
    if (tipo.clase !== 'error') {
      this.juicios.push({ regla, tipo: formatearTipo(tipo), premisas, tramo, esError: false });
    }
    return tipo;
  }

  private resolverTipoSintactico(ts: TipoSintactico): TipoDeL {
    if (ts.clase === 'nombre') {
      const prim = TIPOS_PRIMITIVOS.get(ts.nombre);
      if (prim !== undefined) return prim;
      const est = this.estructuras.get(ts.nombre);
      if (est !== undefined) return est;
      this.error(
        'tipo-no-declarado',
        `el tipo «${ts.nombre}» no está declarado aquí`,
        'solo se pueden usar tipos primitivos o estructuras declaradas antes de este punto (no hay tipos recursivos)',
        'declara la estructura antes de usarla o revisa el nombre del tipo',
        ts.tramo,
      );
      return TIPO_ERROR;
    }
    const parametros: TipoDeL[] = [];
    for (const p of ts.parametros) {
      const tp = this.resolverTipoSintactico(p);
      if (esTipoPrimitivo(tp, 'Nada')) {
        this.error(
          'tipo-nada-prohibido',
          'un parámetro de función no puede tener tipo `Nada`',
          '`Nada` solo describe que una función no devuelve valor',
          'elimina el parámetro o dale un tipo con valor',
          p.tramo,
        );
      }
      parametros.push(tp);
    }
    const retorno = ts.retorno === null ? TIPO_NADA : this.resolverTipoSintactico(ts.retorno);
    return { clase: 'funcion', parametros, retorno };
  }

  comprobarPrograma(programa: Programa): ResultadoTipos {
    for (const decl of programa.declaraciones) {
      this.comprobarDeclaracion(decl);
    }
    return {
      tiposPorNodo: this.tiposPorNodo,
      tiposPorSimbolo: this.tiposPorSimbolo,
      estructuras: this.estructuras,
      estructurasPorId: this.estructurasPorId,
      nativasPorLlamada: this.nativasPorLlamada,
      errores: this.errores,
      juicios: this.juicios,
    };
  }

  private comprobarDeclaracion(decl: Declaracion): void {
    switch (decl.clase) {
      case 'estructura':
        this.comprobarEstructura(decl);
        return;
      case 'ligadura':
        this.comprobarLigadura(decl);
        return;
      case 'funcion':
        this.comprobarFuncionORegla(
          decl.id,
          decl.nombre,
          false,
          decl.parametros,
          decl.retorno,
          decl.cuerpo,
          decl.tramo,
        );
        return;
      case 'regla':
        this.comprobarFuncionORegla(
          decl.id,
          decl.nombre,
          true,
          decl.parametros,
          decl.retorno,
          decl.cuerpo,
          decl.tramo,
        );
    }
  }

  private comprobarEstructura(decl: DeclaracionEstructura): void {
    if (TIPOS_PRIMITIVOS.has(decl.nombre) || this.estructuras.has(decl.nombre)) {
      this.error(
        'estructura-duplicada',
        `ya existe un tipo llamado «${decl.nombre}»`,
        'cada estructura tiene un nombre propio único en el programa',
        'elige otro nombre para esta estructura',
        decl.tramo,
      );
      return;
    }
    const vistos = new Set<string>();
    const campos: CampoDeTipo[] = [];
    for (const campo of decl.campos) {
      if (vistos.has(campo.nombre)) {
        this.error(
          'campo-duplicado',
          `el campo «${campo.nombre}» está repetido en «${decl.nombre}»`,
          'cada campo de una estructura debe tener un nombre único',
          'quita el campo repetido o renómbralo',
          campo.tramo,
        );
        continue;
      }
      vistos.add(campo.nombre);
      const tipo = this.resolverTipoSintactico(campo.tipo);
      if (esTipoPrimitivo(tipo, 'Nada')) {
        this.error(
          'tipo-nada-prohibido',
          `el campo «${campo.nombre}» no puede ser de tipo \`Nada\``,
          '`Nada` no tiene valores que guardar en una estructura',
          'usa `Ent`, `Num`, `Bool`, `Texto`, otra estructura o un tipo función',
          campo.tipo.tramo,
        );
      }
      campos.push({ nombre: campo.nombre, tipo });
    }
    const idEstructura = this.siguienteIdEstructura;
    this.siguienteIdEstructura += 1;
    const est: TipoDeEstructura = { clase: 'estructura', idEstructura, nombre: decl.nombre, campos };
    this.estructuras.set(decl.nombre, est);
    this.estructurasPorId.set(idEstructura, est);
    this.anotar(decl.id, 'estructura', est, `${campos.length} campo(s)`, decl.tramo);
  }

  private comprobarLigadura(sent: Extract<Sentencia, { readonly clase: 'ligadura' }>): void {
    const tipoValor = this.comprobarExpresion(sent.valor);
    let tipoFinal = tipoValor;

    if (esTipoPrimitivo(tipoValor, 'Nada')) {
      this.error(
        'tipo-nada-prohibido',
        `no se puede ligar «${sent.nombre}» a una expresión de tipo \`Nada\``,
        '`Nada` indica ausencia de valor y no se puede guardar en una variable',
        'llama a la función como sentencia suelta sin asignarla a una variable',
        sent.valor.tramo,
      );
      tipoFinal = TIPO_ERROR;
    }

    if (sent.tipo !== null) {
      const anotado = this.resolverTipoSintactico(sent.tipo);
      if (esTipoPrimitivo(anotado, 'Nada')) {
        this.error(
          'tipo-nada-prohibido',
          `«${sent.nombre}» no puede anotarse como \`Nada\``,
          '`Nada` solo puede ir tras `->` en una función',
          'quita la anotación o usa un tipo con valor',
          sent.tipo.tramo,
        );
      } else if (!tiposCompatibles(anotado, tipoValor)) {
        this.error(
          'tipo-incompatible',
          `«${sent.nombre}» espera ${formatearTipo(anotado)}, pero el valor es ${formatearTipo(tipoValor)}`,
          'en L no hay conversiones implícitas entre tipos',
          sugerenciaConversion(anotado, tipoValor),
          sent.valor.tramo,
        );
      }
      tipoFinal = anotado;
    }

    if (sent.mutable && tipoFinal.clase !== 'error' && contieneFuncion(tipoFinal)) {
      this.error(
        'var-con-funcion',
        `una var solo guarda datos: «${sent.nombre}» tiene tipo ${formatearTipo(tipoFinal)}`,
        'si una variable mutable pudiera guardar funciones, una función podría llamarse a sí misma y no terminar',
        'declara la variable con `sea` en lugar de `var`',
        sent.tramo,
      );
    }

    const simId = this.res.simbolosPorDeclaracion.get(sent.id);
    if (simId !== undefined) this.tiposPorSimbolo.set(simId, tipoFinal);
    this.anotar(
      sent.id,
      sent.mutable ? 'var' : 'sea',
      tipoFinal,
      `${sent.nombre}: ${formatearTipo(tipoFinal)}`,
      sent.tramo,
    );
  }

  private comprobarFuncionORegla(
    nodoId: number,
    nombre: string,
    esRegla: boolean,
    parametros: readonly Parametro[],
    retornoSint: TipoSintactico | null,
    cuerpo: Bloque,
    tramo: Tramo,
  ): TipoDeL {
    const tiposParams: TipoDeL[] = [];
    const idsParams = this.res.simbolosDeParametros.get(nodoId) ?? [];
    for (let i = 0; i < parametros.length; i += 1) {
      const p = parametros[i];
      if (p === undefined) continue;
      const tp = this.resolverTipoSintactico(p.tipo);
      if (esTipoPrimitivo(tp, 'Nada')) {
        this.error(
          'tipo-nada-prohibido',
          `el parámetro «${p.nombre}» no puede ser de tipo \`Nada\``,
          '`Nada` no representa un valor que se pueda pasar',
          'cambia el tipo del parámetro o elimínalo',
          p.tipo.tramo,
        );
      }
      tiposParams.push(tp);
      const simId = idsParams[i];
      if (simId !== undefined) this.tiposPorSimbolo.set(simId, tp);
    }
    const retorno = retornoSint === null ? TIPO_NADA : this.resolverTipoSintactico(retornoSint);

    if (esRegla) {
      const p0 = tiposParams[0];
      const p1 = tiposParams[1];
      const firmaOk =
        tiposParams.length === 2 &&
        p0?.clase === 'estructura' &&
        p0.idEstructura === ID_ESTRUCTURA_PARTICULA &&
        p1 !== undefined &&
        esTipoPrimitivo(p1, 'Num') &&
        retorno.clase === 'estructura' &&
        retorno.idEstructura === ID_ESTRUCTURA_PARTICULA;
      if (!firmaOk) {
        this.error(
          'firma-de-regla-invalida',
          `la regla «${nombre}» debe tener la firma \`(p: Particula, dt: Num) -> Particula\``,
          'el anfitrión de partículas llama a cada regla con una `Particula` y el paso de tiempo `dt: Num`, y espera otra `Particula`',
          `escribe \`regla ${nombre}(p: Particula, dt: Num) -> Particula { ... }\``,
          tramo,
        );
      }
    }

    const tipoFn: TipoDeL = { clase: 'funcion', parametros: tiposParams, retorno };
    this.comprobarBloque(cuerpo, retorno);

    if (retorno.clase !== 'error' && !esTipoPrimitivo(retorno, 'Nada') && !bloqueDevuelveSiempre(cuerpo)) {
      this.error(
        'falta-devuelve',
        `la función «${nombre}» promete devolver ${formatearTipo(retorno)}, pero no todos los caminos acaban en \`devuelve\``,
        'sin `devuelve` en todas las ramas podría llegarse al final del bloque sin valor',
        'añade `devuelve ...;` al final o completa la rama `sino` que falta',
        tramo,
      );
    }

    const simId = this.res.simbolosPorDeclaracion.get(nodoId);
    if (simId !== undefined) this.tiposPorSimbolo.set(simId, tipoFn);
    return this.anotar(nodoId, esRegla ? 'regla' : 'funcion', tipoFn, formatearTipo(tipoFn), tramo);
  }

  private comprobarBloque(bloque: Bloque, retornoEsperado: TipoDeL): void {
    for (const sent of bloque.sentencias) {
      this.comprobarSentencia(sent, retornoEsperado);
    }
  }

  private comprobarSentencia(sent: Sentencia, retornoEsperado: TipoDeL): void {
    switch (sent.clase) {
      case 'ligadura':
        this.comprobarLigadura(sent);
        return;
      case 'asignacion': {
        const tipoValor = this.comprobarExpresion(sent.valor);
        const uso = this.res.usos.get(sent.id);
        if (uso?.clase !== 'simbolo') return;
        const tipoVar = this.tiposPorSimbolo.get(uso.simboloId);
        if (tipoVar !== undefined && !tiposCompatibles(tipoVar, tipoValor)) {
          this.error(
            'tipo-incompatible',
            `«${sent.nombre}» es ${formatearTipo(tipoVar)}, no se le puede asignar ${formatearTipo(tipoValor)}`,
            'una variable conserva su tipo durante todo su ámbito',
            sugerenciaConversion(tipoVar, tipoValor),
            sent.valor.tramo,
          );
        }
        return;
      }
      case 'si': {
        const tipoCond = this.comprobarExpresion(sent.condicion);
        if (!tiposCompatibles(TIPO_BOOL, tipoCond)) {
          this.error(
            'tipo-incompatible',
            `la condición de \`si\` debe ser \`Bool\`, no ${formatearTipo(tipoCond)}`,
            'L no convierte números ni textos en verdad o falsedad',
            'escribe una comparación explícita como `x != 0` o `x > 0.0`',
            sent.condicion.tramo,
          );
        }
        this.comprobarBloque(sent.entonces, retornoEsperado);
        if (sent.sino !== null) {
          if (sent.sino.clase === 'bloque') this.comprobarBloque(sent.sino, retornoEsperado);
          else this.comprobarSentencia(sent.sino, retornoEsperado);
        }
        return;
      }
      case 'para': {
        const tDesde = this.comprobarExpresion(sent.desde);
        const tHasta = this.comprobarExpresion(sent.hasta);
        if (!tiposCompatibles(TIPO_ENT, tDesde)) {
          this.error(
            'tipo-incompatible',
            `el inicio del rango de \`para\` debe ser \`Ent\`, no ${formatearTipo(tDesde)}`,
            'los rangos `a..b` solo recorren enteros `Ent`',
            'usa un entero o convierte con `ent(...)`',
            sent.desde.tramo,
          );
        }
        if (!tiposCompatibles(TIPO_ENT, tHasta)) {
          this.error(
            'tipo-incompatible',
            `el fin del rango de \`para\` debe ser \`Ent\`, no ${formatearTipo(tHasta)}`,
            'los rangos `a..b` solo recorren enteros `Ent`',
            'usa un entero o convierte con `ent(...)`',
            sent.hasta.tramo,
          );
        }
        const simId = this.res.simbolosPorDeclaracion.get(sent.id);
        if (simId !== undefined) this.tiposPorSimbolo.set(simId, TIPO_ENT);
        this.comprobarBloque(sent.cuerpo, retornoEsperado);
        return;
      }
      case 'devuelve': {
        if (sent.valor === null) {
          if (retornoEsperado.clase !== 'error' && !esTipoPrimitivo(retornoEsperado, 'Nada')) {
            this.error(
              'tipo-incompatible',
              `\`devuelve;\` sin valor no sirve aquí: la función debe devolver ${formatearTipo(retornoEsperado)}`,
              'solo las funciones sin tipo de retorno (`Nada`) admiten `devuelve;` vacío',
              `añade una expresión de tipo ${formatearTipo(retornoEsperado)} tras \`devuelve\``,
              sent.tramo,
            );
          }
          return;
        }
        const tipoValor = this.comprobarExpresion(sent.valor);
        if (esTipoPrimitivo(retornoEsperado, 'Nada')) {
          this.error(
            'tipo-incompatible',
            `esta función no devuelve valor (\`Nada\`), pero \`devuelve\` entrega ${formatearTipo(tipoValor)}`,
            'la firma de la función no declaró `-> Tipo`',
            `añade \`-> ${formatearTipo(tipoValor)}\` a la función o deja \`devuelve;\` sin expresión`,
            sent.tramo,
          );
        } else if (!tiposCompatibles(retornoEsperado, tipoValor)) {
          this.error(
            'tipo-incompatible',
            `\`devuelve\` entrega ${formatearTipo(tipoValor)}, pero la función espera ${formatearTipo(retornoEsperado)}`,
            'el tipo devuelto debe coincidir exactamente con el de la firma',
            sugerenciaConversion(retornoEsperado, tipoValor),
            sent.valor.tramo,
          );
        }
        return;
      }
      case 'expresion':
        this.comprobarExpresion(sent.expresion);
    }
  }

  private comprobarExpresion(expr: Expresion): TipoDeL {
    switch (expr.clase) {
      case 'entero':
        return this.anotar(expr.id, 'literal-ent', TIPO_ENT, expr.valor.toString(), expr.tramo);
      case 'real':
        return this.anotar(expr.id, 'literal-num', TIPO_NUM, String(expr.valor), expr.tramo);
      case 'texto':
        return this.anotar(expr.id, 'literal-texto', TIPO_TEXTO, 'texto', expr.tramo);
      case 'bool':
        return this.anotar(expr.id, 'literal-bool', TIPO_BOOL, expr.valor ? 'cierto' : 'falso', expr.tramo);
      case 'identificador': {
        const uso = this.res.usos.get(expr.id);
        if (uso === undefined) return this.anotar(expr.id, 'variable', TIPO_ERROR, expr.nombre, expr.tramo);
        if (uso.clase === 'sobrecargada') {
          this.error(
            'sobrecargada-como-valor',
            `«${uso.nombre}» está sobrecargada y solo se puede llamar directamente`,
            'el tipo del argumento decide qué versión elegir al compilar, así que sin argumentos no tiene un único tipo',
            `llama a \`${uso.nombre}(...)\` o envuélvela en una función como \`fn(x: Ent) -> Texto { devuelve ${uso.nombre}(x); }\``,
            expr.tramo,
          );
          return this.anotar(expr.id, 'variable', TIPO_ERROR, expr.nombre, expr.tramo);
        }
        const tipo = this.tiposPorSimbolo.get(uso.simboloId) ?? TIPO_ERROR;
        return this.anotar(expr.id, 'variable', tipo, `${expr.nombre}: ${formatearTipo(tipo)}`, expr.tramo);
      }
      case 'unaria': {
        const t = this.comprobarExpresion(expr.operando);
        if (t.clase === 'error') return this.anotar(expr.id, 'unaria', TIPO_ERROR, expr.operador, expr.tramo);
        if (expr.operador === 'no') {
          if (!esTipoPrimitivo(t, 'Bool')) {
            this.error(
              'tipos-incompatibles-operador',
              `\`no\` espera \`Bool\`, pero recibió ${formatearTipo(t)}`,
              'la negación lógica solo opera sobre booleanos',
              'compara el valor primero o usa `-` si quieres cambiar el signo de un número',
              expr.tramo,
            );
            return this.anotar(expr.id, 'unaria', TIPO_ERROR, 'no', expr.tramo);
          }
          return this.anotar(expr.id, 'unaria-no', TIPO_BOOL, 'no Bool -> Bool', expr.tramo);
        }
        if (!esTipoNumerico(t)) {
          this.error(
            'tipos-incompatibles-operador',
            `\`-\` prefijo espera \`Ent\` o \`Num\`, pero recibió ${formatearTipo(t)}`,
            'solo se puede negar el signo de un número',
            'usa `no` para negar un `Bool`',
            expr.tramo,
          );
          return this.anotar(expr.id, 'unaria', TIPO_ERROR, '-', expr.tramo);
        }
        return this.anotar(expr.id, 'unaria-menos', t, `- ${formatearTipo(t)}`, expr.tramo);
      }
      case 'binaria':
        return this.comprobarBinaria(expr);
      case 'llamada':
        return this.comprobarLlamada(expr);
      case 'campo': {
        const tObj = this.comprobarExpresion(expr.objeto);
        if (tObj.clase === 'error') return this.anotar(expr.id, 'campo', TIPO_ERROR, expr.campo, expr.tramo);
        if (tObj.clase !== 'estructura') {
          this.error(
            'acceso-no-estructura',
            `no se puede leer el campo «${expr.campo}» de un valor de tipo ${formatearTipo(tObj)}`,
            'solo las estructuras tienen campos accesibles con `.`',
            'asegúrate de que la expresión a la izquierda del punto sea una estructura',
            expr.tramo,
          );
          return this.anotar(expr.id, 'campo', TIPO_ERROR, expr.campo, expr.tramo);
        }
        const campo = tObj.campos.find((c) => c.nombre === expr.campo);
        if (campo === undefined) {
          this.error(
            'campo-desconocido',
            `la estructura «${tObj.nombre}» no tiene ningún campo llamado «${expr.campo}»`,
            `los campos de «${tObj.nombre}» son: ${tObj.campos.map((c) => c.nombre).join(', ') || '(ninguno)'}`,
            'revisa el nombre del campo en la declaración de la estructura',
            expr.tramoCampo,
          );
          return this.anotar(expr.id, 'campo', TIPO_ERROR, expr.campo, expr.tramo);
        }
        return this.anotar(
          expr.id,
          'campo',
          campo.tipo,
          `${tObj.nombre}.${campo.nombre}: ${formatearTipo(campo.tipo)}`,
          expr.tramo,
        );
      }
      case 'literal-estructura': {
        const est = this.estructuras.get(expr.nombre);
        if (est === undefined) {
          for (const c of expr.campos) this.comprobarExpresion(c.valor);
          this.error(
            'estructura-no-declarada',
            `no existe ninguna estructura llamada «${expr.nombre}»`,
            'una estructura debe declararse antes de construir valores de ella',
            `declara \`estructura ${expr.nombre} { ... }\` antes de usarla`,
            expr.tramo,
          );
          return this.anotar(expr.id, 'literal-estructura', TIPO_ERROR, expr.nombre, expr.tramo);
        }
        const presentes = new Set<string>();
        for (const init of expr.campos) {
          const tVal = this.comprobarExpresion(init.valor);
          if (presentes.has(init.nombre)) {
            this.error(
              'campo-duplicado',
              `el campo «${init.nombre}» aparece más de una vez en ${est.nombre}`,
              'cada campo debe inicializarse exactamente una vez',
              'deja solo una entrada para ese campo',
              init.tramo,
            );
            continue;
          }
          presentes.add(init.nombre);
          const decl = est.campos.find((c) => c.nombre === init.nombre);
          if (decl === undefined) {
            this.error(
              'campo-desconocido',
              `«${est.nombre}» no tiene ningún campo «${init.nombre}»`,
              `campos válidos: ${est.campos.map((c) => c.nombre).join(', ') || '(ninguno)'}`,
              'quita ese campo o corrige su nombre',
              init.tramo,
            );
          } else if (!tiposCompatibles(decl.tipo, tVal)) {
            this.error(
              'tipo-incompatible',
              `el campo «${init.nombre}» de ${est.nombre} espera ${formatearTipo(decl.tipo)}, no ${formatearTipo(tVal)}`,
              'cada campo debe recibir un valor de su tipo exacto',
              sugerenciaConversion(decl.tipo, tVal),
              init.valor.tramo,
            );
          }
        }
        for (const decl of est.campos) {
          if (!presentes.has(decl.nombre)) {
            this.error(
              'campo-faltante',
              `falta el campo «${decl.nombre}» al construir ${est.nombre}`,
              'en L todos los campos de una estructura deben inicializarse explícitamente',
              `añade \`${decl.nombre}: ...\` dentro de las llaves`,
              expr.tramo,
            );
          }
        }
        return this.anotar(expr.id, 'literal-estructura', est, est.nombre, expr.tramo);
      }
      case 'con': {
        const tBase = this.comprobarExpresion(expr.base);
        if (tBase.clase === 'error') {
          for (const c of expr.campos) this.comprobarExpresion(c.valor);
          return this.anotar(expr.id, 'con', TIPO_ERROR, 'con', expr.tramo);
        }
        if (tBase.clase !== 'estructura') {
          for (const c of expr.campos) this.comprobarExpresion(c.valor);
          this.error(
            'acceso-no-estructura',
            `\`con\` solo se aplica a estructuras, no a ${formatearTipo(tBase)}`,
            '`e con { ... }` crea una copia de una estructura con algunos campos cambiados',
            'usa una expresión cuyo tipo sea una estructura a la izquierda de `con`',
            expr.base.tramo,
          );
          return this.anotar(expr.id, 'con', TIPO_ERROR, 'con', expr.tramo);
        }
        const vistos = new Set<string>();
        for (const init of expr.campos) {
          const tVal = this.comprobarExpresion(init.valor);
          if (vistos.has(init.nombre)) {
            this.error(
              'campo-duplicado',
              `el campo «${init.nombre}» aparece repetido en \`con\``,
              'cada campo a sustituir se indica una sola vez',
              'elimina el campo duplicado',
              init.tramo,
            );
            continue;
          }
          vistos.add(init.nombre);
          const decl = tBase.campos.find((c) => c.nombre === init.nombre);
          if (decl === undefined) {
            this.error(
              'campo-desconocido',
              `«${tBase.nombre}» no tiene ningún campo «${init.nombre}»`,
              `campos válidos: ${tBase.campos.map((c) => c.nombre).join(', ') || '(ninguno)'}`,
              'revisa el nombre del campo',
              init.tramo,
            );
          } else if (!tiposCompatibles(decl.tipo, tVal)) {
            this.error(
              'tipo-incompatible',
              `el campo «${init.nombre}» espera ${formatearTipo(decl.tipo)}, no ${formatearTipo(tVal)}`,
              'el nuevo valor debe tener el mismo tipo que el campo original',
              sugerenciaConversion(decl.tipo, tVal),
              init.valor.tramo,
            );
          }
        }
        return this.anotar(expr.id, 'con', tBase, `${tBase.nombre} con {…}`, expr.tramo);
      }
      case 'funcion-anonima':
        return this.comprobarFuncionORegla(
          expr.id,
          `clausura#${expr.id}`,
          false,
          expr.parametros,
          expr.retorno,
          expr.cuerpo,
          expr.tramo,
        );
    }
  }

  private comprobarBinaria(expr: Extract<Expresion, { readonly clase: 'binaria' }>): TipoDeL {
    const izq = this.comprobarExpresion(expr.izquierdo);
    const der = this.comprobarExpresion(expr.derecho);
    if (izq.clase === 'error' || der.clase === 'error') {
      return this.anotar(expr.id, 'binaria', TIPO_ERROR, expr.operador, expr.tramo);
    }
    const op = expr.operador;
    if (op === 'y' || op === 'o') {
      if (!esTipoPrimitivo(izq, 'Bool') || !esTipoPrimitivo(der, 'Bool')) {
        this.error(
          'tipos-incompatibles-operador',
          `\`${op}\` espera dos \`Bool\`, pero recibió ${formatearTipo(izq)} y ${formatearTipo(der)}`,
          'los operadores lógicos de L solo aceptan valores booleanos',
          'convierte cada operando en una comparación explícita',
          expr.tramoOperador,
        );
        return this.anotar(expr.id, 'logico', TIPO_ERROR, op, expr.tramo);
      }
      return this.anotar(expr.id, 'logico', TIPO_BOOL, `Bool ${op} Bool -> Bool`, expr.tramo);
    }
    if (op === '++') {
      if (!esTipoPrimitivo(izq, 'Texto') || !esTipoPrimitivo(der, 'Texto')) {
        this.error(
          'tipos-incompatibles-operador',
          `\`++\` solo une dos \`Texto\`, pero recibió ${formatearTipo(izq)} y ${formatearTipo(der)}`,
          'L no convierte números ni booleanos a texto de forma automática',
          'envuelve el operando que no sea texto con `texto(...)`',
          expr.tramoOperador,
        );
        return this.anotar(expr.id, 'concatena', TIPO_ERROR, '++', expr.tramo);
      }
      return this.anotar(expr.id, 'concatena', TIPO_TEXTO, 'Texto ++ Texto -> Texto', expr.tramo);
    }
    if (op === '==' || op === '!=') {
      if (!esTipoComparable(izq) || !esTipoComparable(der)) {
        this.error(
          'tipo-no-comparable',
          `no se puede comparar con \`${op}\` valores de tipo ${formatearTipo(izq)} y ${formatearTipo(der)}`,
          'en L solo se comparan con `==` y `!=` los tipos `Ent`, `Num`, `Bool` y `Texto`, nunca estructuras ni funciones',
          'compara los campos de la estructura uno a uno',
          expr.tramoOperador,
        );
        return this.anotar(expr.id, 'igualdad', TIPO_ERROR, op, expr.tramo);
      }
      if (!tiposDeLIguales(izq, der)) {
        this.error(
          'tipos-incompatibles-operador',
          `no se puede comparar ${formatearTipo(izq)} con ${formatearTipo(der)} usando \`${op}\``,
          'los dos lados de una comparación deben tener el mismo tipo',
          sugerenciaConversion(izq, der),
          expr.tramoOperador,
        );
        return this.anotar(expr.id, 'igualdad', TIPO_ERROR, op, expr.tramo);
      }
      return this.anotar(
        expr.id,
        'igualdad',
        TIPO_BOOL,
        `${formatearTipo(izq)} ${op} ${formatearTipo(der)} -> Bool`,
        expr.tramo,
      );
    }
    if (op === '<' || op === '<=' || op === '>' || op === '>=') {
      if (!esTipoNumerico(izq) || !esTipoNumerico(der) || !tiposDeLIguales(izq, der)) {
        this.error(
          'tipos-incompatibles-operador',
          `\`${op}\` espera dos \`Ent\` o dos \`Num\`, pero recibió ${formatearTipo(izq)} y ${formatearTipo(der)}`,
          'no hay conversiones implícitas entre `Ent` y `Num`',
          sugerenciaConversion(izq, der),
          expr.tramoOperador,
        );
        return this.anotar(expr.id, 'orden', TIPO_ERROR, op, expr.tramo);
      }
      return this.anotar(
        expr.id,
        'orden',
        TIPO_BOOL,
        `${formatearTipo(izq)} ${op} ${formatearTipo(der)} -> Bool`,
        expr.tramo,
      );
    }
    // +, -, *, /, %
    if (!esTipoNumerico(izq) || !esTipoNumerico(der) || !tiposDeLIguales(izq, der)) {
      this.error(
        'tipos-incompatibles-operador',
        `\`${op}\` espera dos \`Ent\` o dos \`Num\`, pero recibió ${formatearTipo(izq)} y ${formatearTipo(der)}`,
        'en L no hay conversiones implícitas entre tipos numéricos',
        sugerenciaConversion(izq, der),
        expr.tramoOperador,
      );
      return this.anotar(expr.id, 'aritmetica', TIPO_ERROR, op, expr.tramo);
    }
    return this.anotar(
      expr.id,
      'aritmetica',
      izq,
      `${formatearTipo(izq)} ${op} ${formatearTipo(der)} -> ${formatearTipo(izq)}`,
      expr.tramo,
    );
  }

  private comprobarLlamada(expr: ExpresionLlamada): TipoDeL {
    if (expr.funcion.clase === 'identificador') {
      const uso = this.res.usos.get(expr.funcion.id);
      if (uso?.clase === 'sobrecargada') {
        return this.comprobarSobrecarga(expr, uso.nombre);
      }
      if (uso?.clase === 'simbolo') {
        const sim = this.res.simbolos.get(uso.simboloId);
        if (sim?.origen === 'nativa') {
          const nativaSimple = NATIVA_SIMPLE_POR_NOMBRE.get(sim.nombre);
          if (nativaSimple !== undefined) this.nativasPorLlamada.set(expr.id, nativaSimple);
        }
      }
    }

    const tipoFn = this.comprobarExpresion(expr.funcion);
    const tiposArgs = expr.argumentos.map((a) => this.comprobarExpresion(a));
    if (tipoFn.clase === 'error') {
      return this.anotar(expr.id, 'llamada', TIPO_ERROR, 'llamada', expr.tramo);
    }
    if (tipoFn.clase !== 'funcion') {
      this.error(
        'no-es-funcion',
        `no se puede llamar a un valor de tipo ${formatearTipo(tipoFn)}`,
        'solo los valores con tipo `fn(...)` se pueden invocar con paréntesis',
        'revisa si querías leer una variable en lugar de llamarla',
        expr.funcion.tramo,
      );
      return this.anotar(expr.id, 'llamada', TIPO_ERROR, 'llamada', expr.tramo);
    }
    if (tipoFn.parametros.length !== tiposArgs.length) {
      this.error(
        'aridad-incorrecta',
        `la función espera ${tipoFn.parametros.length} argumento(s), pero recibió ${tiposArgs.length}`,
        'el número de argumentos debe coincidir exactamente con la firma',
        `pasa ${tipoFn.parametros.length} argumento(s) del tipo (${tipoFn.parametros.map(formatearTipo).join(', ')})`,
        expr.tramo,
      );
      return this.anotar(expr.id, 'llamada', tipoFn.retorno, 'llamada', expr.tramo);
    }
    for (let i = 0; i < tiposArgs.length; i += 1) {
      const esperado = tipoFn.parametros[i];
      const recibido = tiposArgs[i];
      const argNodo = expr.argumentos[i];
      if (
        esperado !== undefined &&
        recibido !== undefined &&
        argNodo !== undefined &&
        !tiposCompatibles(esperado, recibido)
      ) {
        this.error(
          'tipo-incompatible',
          `el argumento ${i + 1} espera ${formatearTipo(esperado)}, pero recibió ${formatearTipo(recibido)}`,
          'cada argumento debe coincidir con el tipo del parámetro correspondiente',
          sugerenciaConversion(esperado, recibido),
          argNodo.tramo,
        );
      }
    }
    return this.anotar(expr.id, 'llamada', tipoFn.retorno, `-> ${formatearTipo(tipoFn.retorno)}`, expr.tramo);
  }

  private comprobarSobrecarga(expr: ExpresionLlamada, nombre: NombreNativaSobrecargada): TipoDeL {
    const args = expr.argumentos.map((a) => this.comprobarExpresion(a));
    if (args.some((t) => t.clase === 'error')) {
      return this.anotar(expr.id, 'sobrecarga', TIPO_ERROR, nombre, expr.tramo);
    }

    if (nombre === 'texto') {
      if (args.length !== 1 || args[0] === undefined) {
        this.error(
          'aridad-incorrecta',
          `\`texto\` espera 1 argumento, pero recibió ${args.length}`,
          'convierte un único valor primitivo a `Texto`',
          'escribe `texto(valor)`',
          expr.tramo,
        );
        return this.anotar(expr.id, 'sobrecarga', TIPO_TEXTO, nombre, expr.tramo);
      }
      const a0 = args[0];
      if (esTipoPrimitivo(a0, 'Ent')) {
        this.nativasPorLlamada.set(expr.id, 'texto_e');
        return this.anotar(expr.id, 'sobrecarga', TIPO_TEXTO, 'texto(Ent) -> Texto', expr.tramo);
      }
      if (esTipoPrimitivo(a0, 'Num')) {
        this.nativasPorLlamada.set(expr.id, 'texto_n');
        return this.anotar(expr.id, 'sobrecarga', TIPO_TEXTO, 'texto(Num) -> Texto', expr.tramo);
      }
      if (esTipoPrimitivo(a0, 'Bool')) {
        this.nativasPorLlamada.set(expr.id, 'texto_b');
        return this.anotar(expr.id, 'sobrecarga', TIPO_TEXTO, 'texto(Bool) -> Texto', expr.tramo);
      }
      if (esTipoPrimitivo(a0, 'Texto')) {
        this.nativasPorLlamada.set(expr.id, 'texto_t');
        return this.anotar(expr.id, 'sobrecarga', TIPO_TEXTO, 'texto(Texto) -> Texto', expr.tramo);
      }
      this.error(
        'sobrecarga-sin-coincidencia',
        `\`texto\` no admite valores de tipo ${formatearTipo(a0)}`,
        'solo convierte `Ent`, `Num`, `Bool` o `Texto`',
        'formatea cada campo primitivo por separado y únelos con `++`',
        expr.tramo,
      );
      return this.anotar(expr.id, 'sobrecarga', TIPO_ERROR, nombre, expr.tramo);
    }

    if (nombre === 'abs') {
      if (args.length !== 1 || args[0] === undefined) {
        this.error(
          'aridad-incorrecta',
          `\`abs\` espera 1 argumento, pero recibió ${args.length}`,
          'calcula el valor absoluto de un `Ent` o un `Num`',
          'escribe `abs(x)`',
          expr.tramo,
        );
        return this.anotar(expr.id, 'sobrecarga', TIPO_ERROR, nombre, expr.tramo);
      }
      const a0 = args[0];
      if (esTipoPrimitivo(a0, 'Ent')) {
        this.nativasPorLlamada.set(expr.id, 'abs_e');
        return this.anotar(expr.id, 'sobrecarga', TIPO_ENT, 'abs(Ent) -> Ent', expr.tramo);
      }
      if (esTipoPrimitivo(a0, 'Num')) {
        this.nativasPorLlamada.set(expr.id, 'abs_n');
        return this.anotar(expr.id, 'sobrecarga', TIPO_NUM, 'abs(Num) -> Num', expr.tramo);
      }
      this.error(
        'sobrecarga-sin-coincidencia',
        `\`abs\` espera \`Ent\` o \`Num\`, pero recibió ${formatearTipo(a0)}`,
        'el valor absoluto solo se define sobre tipos numéricos',
        'pasa un valor de tipo `Ent` o `Num`',
        expr.tramo,
      );
      return this.anotar(expr.id, 'sobrecarga', TIPO_ERROR, nombre, expr.tramo);
    }

    // `min` o `max`
    if (args.length !== 2 || args[0] === undefined || args[1] === undefined) {
      this.error(
        'aridad-incorrecta',
        `\`${nombre}\` espera 2 argumentos, pero recibió ${args.length}`,
        `\`${nombre}\` compara dos \`Ent\` o dos \`Num\``,
        `escribe \`${nombre}(a, b)\``,
        expr.tramo,
      );
      return this.anotar(expr.id, 'sobrecarga', TIPO_ERROR, nombre, expr.tramo);
    }
    const [a0, a1] = args;
    if (esTipoPrimitivo(a0, 'Ent') && esTipoPrimitivo(a1, 'Ent')) {
      this.nativasPorLlamada.set(expr.id, nombre === 'min' ? 'min_e' : 'max_e');
      return this.anotar(expr.id, 'sobrecarga', TIPO_ENT, `${nombre}(Ent, Ent) -> Ent`, expr.tramo);
    }
    if (esTipoPrimitivo(a0, 'Num') && esTipoPrimitivo(a1, 'Num')) {
      this.nativasPorLlamada.set(expr.id, nombre === 'min' ? 'min_n' : 'max_n');
      return this.anotar(expr.id, 'sobrecarga', TIPO_NUM, `${nombre}(Num, Num) -> Num`, expr.tramo);
    }
    this.error(
      'sobrecarga-sin-coincidencia',
      `\`${nombre}\` espera dos \`Ent\` o dos \`Num\`, pero recibió ${formatearTipo(a0)} y ${formatearTipo(a1)}`,
      'los dos argumentos deben tener el mismo tipo numérico',
      sugerenciaConversion(a0, a1),
      expr.tramo,
    );
    return this.anotar(expr.id, 'sobrecarga', TIPO_ERROR, nombre, expr.tramo);
  }
}

function sugerenciaConversion(a: TipoDeL, b: TipoDeL): string {
  if (
    (esTipoPrimitivo(a, 'Ent') && esTipoPrimitivo(b, 'Num')) ||
    (esTipoPrimitivo(a, 'Num') && esTipoPrimitivo(b, 'Ent'))
  ) {
    return 'convierte explícitamente con `num(...)` para operar en `Num` o con `ent(...)` para pasar a `Ent`';
  }
  return 'asegúrate de que ambos lados tengan el mismo tipo';
}

export function comprobarPrograma(programa: Programa, resolucion: ResultadoResolucion): ResultadoTipos {
  return new Comprobador(resolucion).comprobarPrograma(programa);
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-comprobador-de-tipos-de-l`)                        */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionTipos {
  readonly fuente: string;
}

export interface EstadoTipos {
  readonly juicios: readonly JuicioDeTipo[];
  readonly paso: number;
  readonly errores: readonly ErrorDeL[];
  readonly terminado: boolean;
}

export type AccionTipos = 'avanzar';

export type SucesoTipos =
  | { readonly tipo: 'juicio'; readonly juicio: JuicioDeTipo }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorTipos: Motor<ConfiguracionTipos, EstadoTipos, AccionTipos, SucesoTipos> = {
  id: 'ins-comprobador-de-tipos-de-l',

  iniciar: ({ fuente }) => {
    const sint = analizarCodigo(fuente);
    const res = resolverPrograma(sint.programa);
    const tipos = comprobarPrograma(sint.programa, res);
    return {
      juicios: tipos.juicios,
      paso: 0,
      errores: [...sint.errores, ...res.errores, ...tipos.errores],
      terminado: tipos.juicios.length === 0,
    };
  },

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'El comprobador ya revisó todos los nodos.' }],
      };
    }
    const juicio = estado.juicios[estado.paso];
    if (juicio === undefined) return { estado: { ...estado, terminado: true }, sucesos: [] };
    const siguientePaso = estado.paso + 1;
    return {
      estado: { ...estado, paso: siguientePaso, terminado: siguientePaso >= estado.juicios.length },
      sucesos: [{ tipo: 'juicio', juicio }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.paso,

  narrar: (suceso) => {
    if (suceso.tipo === 'sin-efecto') return { texto: suceso.motivo };
    const { juicio } = suceso;
    if (juicio.esError) {
      return {
        texto: `Falla la regla «${juicio.regla}» en ${formatearPosicion(juicio.tramo.inicio)}: ${juicio.premisas}.`,
      };
    }
    return {
      texto: `Regla «${juicio.regla}» deduce ${juicio.tipo} (${juicio.premisas}) en ${formatearPosicion(juicio.tramo.inicio)}.`,
    };
  },

  piezas: (estado) => ['juicio-actual', ...estado.errores.map((_, i) => `error-${i}`)],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'juicio-actual') {
      const actual = estado.juicios[Math.max(0, estado.paso - 1)];
      return {
        id,
        padre: null,
        nombre: 'Último juicio de tipos',
        valor: actual !== undefined ? `${actual.regla} -> ${actual.tipo}` : 'pendiente',
        explicacion:
          actual !== undefined
            ? `${actual.premisas} (${formatearPosicion(actual.tramo.inicio)}).`
            : 'Aún no se ha evaluado ningún nodo.',
        partes: [],
        relaciones: [],
      };
    }
    if (id.startsWith('error-')) {
      const idx = Number.parseInt(id.slice('error-'.length), 10);
      const err = estado.errores[idx];
      if (err === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Error de tipos ${idx}`,
        valor: err.codigo,
        explicacion: `${err.mensaje}. ${err.sugerencia}.`,
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el paso no supera el número de juicios',
      seCumple: (e) => e.paso >= 0 && e.paso <= e.juicios.length,
    },
  ],
};
