import { describe, expect, it } from 'vitest';
import { partirEnFichas } from './lexico.ts';
import { comprobarTipos, seSostiene, type SucesoDeTipos } from './comprobador.ts';
import { trozoDe } from './posicion.ts';
import { resolverNombres } from './resolutor.ts';
import { analizarSintaxis } from './sintactico.ts';
import { escribirTipoDeL } from './tipos.ts';

/** Todo lo que hace el comprobador con un programa, en una línea por suceso. */
function contar(fuente: string): string {
  const { texto, fichas } = partirEnFichas(fuente);
  const { programa } = analizarSintaxis({ texto, fichas });
  const nombres = resolverNombres(programa);
  const corto = (trozo: string): string => trozo.replace(/\s+/gu, ' ').slice(0, 60);
  const escribir = (suceso: SucesoDeTipos): string => {
    switch (suceso.tipo) {
      case 'entra':
        return `entra en ${corto(trozoDe(texto, suceso.tramo))}`;
      case 'apunta':
        return `  ${suceso.nombre}: ${escribirTipoDeL(suceso.deTipo)}`;
      case 'error':
        return `  ERROR ${suceso.error.codigo}`;
      case 'juicio': {
        const { regla, tramo, premisas, tipo } = suceso.juicio;
        const sale = tipo === null ? '' : `: ${escribirTipoDeL(tipo)}`;
        const primera = `  ${seSostiene(suceso.juicio) ? 'sí' : 'no'} [${regla}] ${corto(trozoDe(texto, tramo))}${sale}`;
        return [
          primera,
          ...premisas.map((premisa) => `      ${premisa.seCumple ? 'sí' : 'no'}: ${premisa.texto}`),
        ].join('\n');
      }
    }
  };
  const lineas: string[] = [];
  comprobarTipos({ texto, programa, nombres }, (suceso) => lineas.push(escribir(suceso)));
  // Las constantes y las nativas se apuntan siempre igual, y no dicen nada del programa.
  return lineas.slice(lineas.findIndex((linea) => linea.startsWith('entra'))).join('\n');
}

const BIEN = `estructura Punto { x: Num, y: Num }
estructura Par { a: Punto, f: fn(Ent) -> Ent }
sea MAX: Ent = 9;
fn aplica(f: fn(Ent) -> Ent, n: Ent) -> Ent { devuelve f(n); }
fn nada() { devuelve; }
fn sigue(n: Ent) -> Bool {
  si n > 3 y n != MAX { devuelve cierto; } sino si no (n == 4) { devuelve falso; } sino { nada(); }
  devuelve "a" ++ "b" == "ab" o falso;
}
fn principal() {
  var p = Punto { y: 1.0, x: -2.0 };
  p = p con { x: p.x * 2.0 };
  sea g = fn(n: Ent) -> Ent { devuelve n + 1; };
  para i en 0..aplica(g, 3) { escribe(texto(min(i, 2)) ++ texto(raiz(p.x))); }
  sea justo = 1111111 + 2222222 + 3333333 + 4444;
  sea largo = 1111111 + 2222222 + 3333333 + 44444;
  sea par = Par { a: p, f: g };
}
regla cae(p: Particula, dt: Num) -> Particula { devuelve p con { vy: p.vy - 9.8 * dt }; }
`;

const MAL = `estructura P { a: Ent, a: Num, b: Otro }
estructura P { c: Ent }
fn vacia() {}
fn promete(n: Ent) -> Ent { si n > 0 { devuelve 1; } }
fn cruzadas() { devuelve 1; }
fn sin_valor() -> Ent { devuelve; }
fn mal_valor() -> Ent { devuelve 1.0; }
fn devuelve_nada() -> Ent { devuelve vacia(); }
fn devuelve_nada_sin_prometer() { devuelve vacia(); }
fn principal(n: Ent) -> Ent {
  var g = fn() {};
  no_esta = 1;
  g = 2;
  si n { } sino { }
  para i en 0.5..n { }
  sea a = n + 1.0;
  sea b = a + 1;
  sea c = a == a;
  sea d = vacia == vacia;
  sea e = "a" ++ 1;
  sea f = 1 y cierto;
  sea h = no n;
  sea i = -"a";
  sea j = n(1, a);
  sea k = a(1);
  sea l = promete(1, 2);
  sea m = promete(a);
  sea o = min(1);
  sea q = min(1, 2.0);
  sea r = min(a, 1);
  sea s = min(1, a);
  sea t = texto(a);
  sea u = texto(vacia);
  sea v = n.x;
  sea w = a.x;
  sea x = P { a: 1 };
  sea y = P { a: 1.0, z: 2, a: 1 };
  sea z = x.b;
  sea aa = x.zz;
  sea bb = Nadie { a: 1 };
  sea cc = n con { a: 1 };
  sea dd = a con { a: 1 };
  sea ee = x con { zz: 1 };
  sea ff: Num = 1;
  sea gg = texto;
  sea hh = vacia();
  sea ii = fn(p: Nada) -> Ent { devuelve 1; };
  devuelve 2;
}
regla mala(p: Particula) -> Particula { devuelve p; }
sea despues: Ultima = 1;
estructura Ultima { a: Ultima }
`;

describe('los juicios de tipos', () => {
  it('de un programa que usa todas las construcciones', async () => {
    const cuento = contar(BIEN);
    expect(cuento).not.toContain('ERROR');
    expect(cuento).not.toMatch(/^ +no/mu);
    await expect(`${cuento}\n`).toMatchFileSnapshot('_pruebas/juicios.txt');
  });

  it('de uno en el que casi nada encaja', async () => {
    await expect(`${contar(MAL)}\n`).toMatchFileSnapshot('_pruebas/juicios-que-fallan.txt');
  });
});
