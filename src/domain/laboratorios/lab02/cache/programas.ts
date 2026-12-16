/**
 * Generadores deterministas de secuencias de accesos para la mesa `lab02/cache`.
 *
 * Cada programa produce la lista exacta de accesos que ejecutará el motor y las líneas de código
 * equivalentes que se muestran junto a la simulación.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Acceso, TipoDeAcceso } from '../comun/cache.ts';

export interface PasoDePrograma {
  readonly acceso: Acceso;
  readonly etiqueta: string;
  readonly lineaCodigo: number;
}

export type ProgramaDeCache =
  | {
      readonly tipo: 'filas';
      readonly filas: number;
      readonly columnas: number;
      readonly bytesPorElemento: number;
      readonly base: number;
      readonly escritura: boolean;
    }
  | {
      readonly tipo: 'columnas';
      readonly filas: number;
      readonly columnas: number;
      readonly bytesPorElemento: number;
      readonly base: number;
      readonly escritura: boolean;
    }
  | {
      readonly tipo: 'zancada';
      readonly base: number;
      readonly paso: number;
      readonly cantidad: number;
      readonly rondas: number;
      readonly bytesPorElemento: number;
      readonly tipoAcceso: TipoDeAcceso;
    }
  | {
      readonly tipo: 'punteros';
      readonly base: number;
      readonly nodos: number;
      readonly bytesPorNodo: number;
      readonly pasos: number;
      readonly semilla: number;
    }
  | {
      readonly tipo: 'azar';
      readonly base: number;
      readonly lineas: number;
      readonly bytesPorLinea: number;
      readonly pasos: number;
      readonly semilla: number;
    }
  | {
      readonly tipo: 'bloques';
      readonly lado: number;
      readonly bloque: number;
      readonly bytesPorElemento: number;
      readonly baseOrigen: number;
      readonly baseDestino: number | null;
    }
  | {
      readonly tipo: 'transponer-ingenuo';
      readonly lado: number;
      readonly bytesPorElemento: number;
      readonly baseOrigen: number;
      readonly baseDestino: number;
    }
  | {
      readonly tipo: 'secuencia';
      readonly nombre: string;
      readonly pasos: readonly { readonly acceso: Acceso; readonly etiqueta: string }[];
    };

export function codigoDelPrograma(programa: ProgramaDeCache): readonly string[] {
  switch (programa.tipo) {
    case 'filas':
      return [
        `for (int f = 0; f < ${programa.filas}; f++)`,
        `  for (int c = 0; c < ${programa.columnas}; c++)`,
        programa.escritura ? '    a[f][c] = f + c;' : '    suma += a[f][c];',
      ];
    case 'columnas':
      return [
        `for (int c = 0; c < ${programa.columnas}; c++)`,
        `  for (int f = 0; f < ${programa.filas}; f++)`,
        programa.escritura ? '    a[f][c] = f + c;' : '    suma += a[f][c];',
      ];
    case 'zancada':
      return [
        `for (int r = 0; r < ${programa.rondas}; r++)`,
        `  for (int i = 0; i < ${programa.cantidad}; i++)`,
        `    acceder(base + i * ${programa.paso});`,
      ];
    case 'punteros':
      return ['Nodo *p = &nodos[0];', `for (int i = 0; i < ${programa.pasos}; i++)`, '  p = p->siguiente;'];
    case 'azar':
      return [`for (int i = 0; i < ${programa.pasos}; i++)`, '  suma += datos[indice_al_azar[i]];'];
    case 'bloques':
      return programa.baseDestino === null
        ? [
            `for (int bf = 0; bf < ${programa.lado}; bf += ${programa.bloque})`,
            `  for (int bc = 0; bc < ${programa.lado}; bc += ${programa.bloque})`,
            '    for (int f = bf; f < bf + B; f++) for (int c = bc; c < bc + B; c++) suma += a[f][c];',
          ]
        : [
            `for (int bf = 0; bf < ${programa.lado}; bf += ${programa.bloque})`,
            `  for (int bc = 0; bc < ${programa.lado}; bc += ${programa.bloque})`,
            '    for (int f = bf; f < bf + B; f++) for (int c = bc; c < bc + B; c++) b[c][f] = a[f][c];',
          ];
    case 'transponer-ingenuo':
      return [
        `for (int f = 0; f < ${programa.lado}; f++)`,
        `  for (int c = 0; c < ${programa.lado}; c++)`,
        '    b[c][f] = a[f][c];',
      ];
    case 'secuencia':
      return programa.pasos.map(({ etiqueta }) => etiqueta);
  }
}

export function pasosDelPrograma(programa: ProgramaDeCache): readonly PasoDePrograma[] {
  const resultado: PasoDePrograma[] = [];
  switch (programa.tipo) {
    case 'filas': {
      const tipo: TipoDeAcceso = programa.escritura ? 'escritura' : 'lectura';
      for (let f = 0; f < programa.filas; f += 1) {
        for (let c = 0; c < programa.columnas; c += 1) {
          const direccion = programa.base + (f * programa.columnas + c) * programa.bytesPorElemento;
          resultado.push({
            acceso: { tipo, direccion, bytes: programa.bytesPorElemento },
            etiqueta: `\`a[${f}][${c}]\``,
            lineaCodigo: 2,
          });
        }
      }
      return resultado;
    }
    case 'columnas': {
      const tipo: TipoDeAcceso = programa.escritura ? 'escritura' : 'lectura';
      for (let c = 0; c < programa.columnas; c += 1) {
        for (let f = 0; f < programa.filas; f += 1) {
          const direccion = programa.base + (f * programa.columnas + c) * programa.bytesPorElemento;
          resultado.push({
            acceso: { tipo, direccion, bytes: programa.bytesPorElemento },
            etiqueta: `\`a[${f}][${c}]\``,
            lineaCodigo: 2,
          });
        }
      }
      return resultado;
    }
    case 'zancada': {
      for (let r = 0; r < programa.rondas; r += 1) {
        for (let i = 0; i < programa.cantidad; i += 1) {
          const direccion = programa.base + i * programa.paso;
          resultado.push({
            acceso: { tipo: programa.tipoAcceso, direccion, bytes: programa.bytesPorElemento },
            etiqueta: `ronda ${r + 1}, índice ${i}`,
            lineaCodigo: 2,
          });
        }
      }
      return resultado;
    }
    case 'punteros': {
      const orden = Array.from({ length: programa.nodos }, (_, i) => i);
      let azar = crearAzar(programa.semilla);
      for (let i = programa.nodos - 1; i > 0; i -= 1) {
        const tirada = tirarEntero(azar, 0, i - 1);
        azar = tirada.azar;
        const j = tirada.valor;
        const actual = orden[i] ?? 0;
        orden[i] = orden[j] ?? 0;
        orden[j] = actual;
      }
      const siguiente = Array.from({ length: programa.nodos }, () => 0);
      for (let i = 0; i < programa.nodos; i += 1) {
        const desde = orden[i] ?? 0;
        siguiente[desde] = orden[(i + 1) % programa.nodos] ?? 0;
      }
      let nodo = 0;
      for (let paso = 0; paso < programa.pasos; paso += 1) {
        const direccion = programa.base + nodo * programa.bytesPorNodo;
        resultado.push({
          acceso: { tipo: 'lectura', direccion, bytes: 8 },
          etiqueta: `nodo ${nodo}`,
          lineaCodigo: 2,
        });
        nodo = siguiente[nodo] ?? 0;
      }
      return resultado;
    }
    case 'azar': {
      let azar = crearAzar(programa.semilla);
      for (let paso = 0; paso < programa.pasos; paso += 1) {
        const tirada = tirarEntero(azar, 0, Math.max(0, programa.lineas - 1));
        azar = tirada.azar;
        const direccion = programa.base + tirada.valor * programa.bytesPorLinea;
        resultado.push({
          acceso: { tipo: 'lectura', direccion, bytes: 4 },
          etiqueta: `línea ${tirada.valor}`,
          lineaCodigo: 1,
        });
      }
      return resultado;
    }
    case 'bloques': {
      for (let bf = 0; bf < programa.lado; bf += programa.bloque) {
        for (let bc = 0; bc < programa.lado; bc += programa.bloque) {
          const finF = Math.min(bf + programa.bloque, programa.lado);
          const finC = Math.min(bc + programa.bloque, programa.lado);
          for (let f = bf; f < finF; f += 1) {
            for (let c = bc; c < finC; c += 1) {
              const dirOrigen = programa.baseOrigen + (f * programa.lado + c) * programa.bytesPorElemento;
              resultado.push({
                acceso: { tipo: 'lectura', direccion: dirOrigen, bytes: programa.bytesPorElemento },
                etiqueta: `\`a[${f}][${c}]\``,
                lineaCodigo: 2,
              });
              if (programa.baseDestino !== null) {
                const dirDestino = programa.baseDestino + (c * programa.lado + f) * programa.bytesPorElemento;
                resultado.push({
                  acceso: { tipo: 'escritura', direccion: dirDestino, bytes: programa.bytesPorElemento },
                  etiqueta: `\`b[${c}][${f}]\``,
                  lineaCodigo: 2,
                });
              }
            }
          }
        }
      }
      return resultado;
    }
    case 'transponer-ingenuo': {
      for (let f = 0; f < programa.lado; f += 1) {
        for (let c = 0; c < programa.lado; c += 1) {
          const dirOrigen = programa.baseOrigen + (f * programa.lado + c) * programa.bytesPorElemento;
          const dirDestino = programa.baseDestino + (c * programa.lado + f) * programa.bytesPorElemento;
          resultado.push({
            acceso: { tipo: 'lectura', direccion: dirOrigen, bytes: programa.bytesPorElemento },
            etiqueta: `\`a[${f}][${c}]\``,
            lineaCodigo: 2,
          });
          resultado.push({
            acceso: { tipo: 'escritura', direccion: dirDestino, bytes: programa.bytesPorElemento },
            etiqueta: `\`b[${c}][${f}]\``,
            lineaCodigo: 2,
          });
        }
      }
      return resultado;
    }
    case 'secuencia':
      return programa.pasos.map(({ acceso, etiqueta }, lineaCodigo) => ({ acceso, etiqueta, lineaCodigo }));
  }
}
