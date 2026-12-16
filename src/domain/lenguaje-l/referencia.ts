/**
 * Fachada del frente común de L y programas de referencia de la especificación (sección 13).
 */
import type { Programa } from './ast.ts';
import { comprobarPrograma, type ResultadoTipos } from './comprobador.ts';
import type { Ficha } from './fichas.ts';
import type { ErrorDeL } from './posicion.ts';
import { resolverPrograma, type ResultadoResolucion } from './resolutor.ts';
import { analizarCodigo } from './sintactico.ts';

export interface ProgramaAnalizado {
  readonly fuente: string;
  readonly fichas: readonly Ficha[];
  readonly programa: Programa;
  readonly resolucion: ResultadoResolucion;
  readonly tipos: ResultadoTipos;
  readonly errores: readonly ErrorDeL[];
}

/** Ejecuta el frente común entero: léxico, sintáctico, resolutor de nombres y comprobador de tipos. */
export function analizarPrograma(fuente: string): ProgramaAnalizado {
  const sint = analizarCodigo(fuente);
  const resolucion = resolverPrograma(sint.programa);
  const tipos = comprobarPrograma(sint.programa, resolucion);
  return {
    fuente,
    fichas: sint.fichas,
    programa: sint.programa,
    resolucion,
    tipos,
    errores: [...sint.errores, ...resolucion.errores, ...tipos.errores],
  };
}

export const PROGRAMA_HOLA = `fn cuadrado(n: Ent) -> Ent {
    devuelve n * n;
}

fn principal() {
    var suma = 0;
    para i en 1..11 {
        suma = suma + cuadrado(i);
    }
    escribe("suma de cuadrados: " ++ texto(suma));
    escribe("raíz de 2: " ++ texto(raiz(2.0)));
    escribe("7 / -2 = " ++ texto(7 / -2) ++ ", 7 % -2 = " ++ texto(7 % -2));
    escribe("0.1 + 0.2 = " ++ texto(0.1 + 0.2));
    escribe("1.0 / 0.0 = " ++ texto(1.0 / 0.0));
    escribe(texto(no 1 == 2));
}
`;

export const PROGRAMA_CONTADOR = `fn contador() -> fn() -> Ent {
    var n = 0;
    devuelve fn() -> Ent {
        n = n + 1;
        devuelve n;
    };
}

fn principal() {
    sea a = contador();
    sea b = contador();
    a();
    a();
    sea ra = a();
    sea rb = b();
    escribe("a: " ++ texto(ra) ++ ", b: " ++ texto(rb));
}
`;

export const PROGRAMA_REGLAS = `sea G = 9.8;
sea REBOTE = 0.9;

regla gravedad(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - G * dt };
}

regla mueve(p: Particula, dt: Num) -> Particula {
    devuelve p con {
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        edad: p.edad + 1,
    };
}

regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < RADIO {
        devuelve p con { y: RADIO, vy: -p.vy * REBOTE };
    }
    devuelve p;
}
`;

export const PROGRAMA_MUESTRA = `sea a = "global";

fn principal() {
    sea muestra = fn() {
        escribe(a);
    };
    muestra();
    sea a = "bloque";
    muestra();
    escribe(a);
}
`;

export const PROGRAMA_DESBORDA = `fn principal() {
    var m = 9223372036854775807;
    escribe(texto(m));
    m = m + 1;
}
`;

export const PROGRAMA_PRESUPUESTO_LIMITE = `fn principal() {
    var s = 0;
    para i en 0..1000 {
        para j en 0..998 {
            s = s + 1;
        }
    }
    escribe(texto(s));
}
`;

export const PROGRAMA_PRESUPUESTO_AGOTADO = `fn principal() {
    var s = 0;
    para i en 0..1000 {
        para j en 0..999 {
            s = s + 1;
        }
    }
    escribe(texto(s));
}
`;
