import { describe, expect, it } from 'vitest';
import { loQueSeLee } from '../comun/_pruebas/lectura.ts';
import { comprobarPrograma } from './rust.ts';
import { mesaDePrestamos as mesa } from './mesa.ts';
import type { Accion } from './tipos.ts';

const { motor } = mesa;
const LEER: Accion = { tipo: 'leer' };
const leer = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => LEER);
const escribir = (...lineas: readonly string[]): Accion => ({ tipo: 'escribir', codigo: lineas.join('\n') });
const enMain = (...lineas: readonly string[]): string =>
  ['fn main() {', ...lineas.map((linea) => `    ${linea}`), '}'].join('\n');

const historias: readonly { titulo: string; codigo: string; acciones: readonly Accion[] }[] = [
  {
    titulo: 'El lector arregla el vector que crece',
    codigo: enMain('let mut v = vec![1, 2];', 'let r = &v[0];', 'v.push(3);', 'println!("{}", r);'),
    acciones: [
      ...leer(4),
      { tipo: 'bajar-linea', linea: 4 },
      { tipo: 'bajar-linea', linea: 4 },
      { tipo: 'subir-linea', linea: 1 },
      { tipo: 'bajar-linea', linea: 6 },
      { tipo: 'desde-el-principio' },
      { tipo: 'desde-el-principio' },
      LEER,
      { tipo: 'cambiar-linea', linea: 3, texto: '    let r = &mut v[0];' },
      { tipo: 'reglas', reglas: 'llaves' },
      { tipo: 'reglas', reglas: 'llaves' },
      { tipo: 'reglas', reglas: 'usos' },
      { tipo: 'quitar-linea', linea: 5 },
      { tipo: 'quitar-linea', linea: 12 },
      LEER,
    ],
  },
  {
    titulo: 'Lo que la mesa no entiende',
    codigo: enMain('let f = |x| x;'),
    acciones: [
      LEER,
      LEER,
      escribir('fn main() {', '    let v = Vec::new();', '}'),
      escribir('fn main() {', '    let x = y;', '}'),
      escribir('fn main() {', '    let x: bool = 3;', '}'),
    ],
  },
  {
    titulo: 'Los errores que no salen en las escenas',
    codigo: enMain(
      'let x: i32;',
      'println!("{}", x);',
      'let y = 1;',
      'y = 2;',
      'let s = String::from("a");',
      's.push_str("b");',
    ),
    acciones: [
      ...leer(8),
      escribir('fn f(a: &String) -> String {', '    a.push_str("b");', '    *a', '}'),
      ...leer(4),
      { tipo: 'desde-el-principio' },
      ...leer(4),
      escribir("fn f<'a>(a: &'a i32, b: &i32) -> &'a i32 {", '    b', '}'),
      { tipo: 'desde-el-principio' },
      ...leer(3),
      escribir("fn g(x: &'static i32) {}", 'fn f(x: &i32) {', '    g(x);', '}'),
      { tipo: 'desde-el-principio' },
      ...leer(4),
      escribir("fn f<'a, 'b>(a: &'a i32, b: &'b i32) -> &'a i32 {", '    b', '}'),
      { tipo: 'desde-el-principio' },
      ...leer(3),
      escribir("fn f(a: &'b i32) {}"),
      { tipo: 'desde-el-principio' },
      LEER,
    ],
  },
  {
    titulo: 'Un préstamo que estorba de cada manera',
    codigo: enMain(
      'let mut s = String::from("a");',
      'let r = &mut s;',
      'let q = &mut s;',
      'println!("{}", s.len());',
      's = String::from("b");',
      'drop(s);',
      'r.push_str("c");',
      'let mut n = 1;',
      'let m = &mut n;',
      'let k = n;',
      '*m = k;',
    ),
    acciones: leer(13),
  },
  {
    titulo: 'Un temporal, un campo y dos variables con el mismo nombre',
    codigo: [
      'struct Nave { nombre: String, vida: i32 }',
      'fn main() {',
      '    let r = &vec![1, 2];',
      '    let n = Nave { nombre: String::from("a"), vida: 3 };',
      '    let s = n.nombre;',
      '    println!("{}", n.vida);',
      '    let n = s;',
      '    let t;',
      '    t = primero(&vec![3, 4]);',
      '    println!("{} {} {}", r[0], n, t);',
      '}',
      '',
      'fn primero(v: &Vec<i32>) -> &i32 {',
      '    &v[0]',
      '}',
    ].join('\n'),
    acciones: leer(14),
  },
];

describe('lo que se lee en la mesa de los préstamos', () => {
  it('está escrito como se revisó', async () => {
    const otras = historias.map(({ titulo, codigo, acciones }) => ({
      titulo,
      partida: motor.iniciar({ codigo }),
      acciones,
    }));
    await expect(loQueSeLee(mesa, otras)).toMatchFileSnapshot('./_pruebas/lo-que-se-lee.txt');
  });

  it('la mesa entiende todos los programas que trae', () => {
    for (const { configuracion, comparar } of mesa.escenarios)
      for (const { codigo } of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(comprobarPrograma(codigo)).not.toHaveProperty('porque');
  });
});
