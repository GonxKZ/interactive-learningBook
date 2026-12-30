/**
 * Compila y ejecuta cada programa de `programas.ts` y guarda en qué orden se destruyen sus textos.
 *
 *   node pruebas/ins-dueno-y-movimientos/contrastar.ts
 *
 * Para que se vea, el `String` de cada programa es otro que lo escribe al destruirse.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PROGRAMAS } from './programas.ts';

const PRELUDIO = `#![allow(warnings)]
#[derive(Clone)]
struct String(std::string::String);
impl Drop for String { fn drop(&mut self) { std::println!("destruye {}", self.0); } }
impl String {
    fn new() -> Self { String(std::string::String::new()) }
    fn from(texto: &str) -> Self { String(texto.into()) }
    fn push_str(&mut self, texto: &str) { self.0.push_str(texto); }
    fn clear(&mut self) { self.0.clear(); }
    fn to_string(&self) -> Self { self.clone() }
}
impl std::ops::Deref for String { type Target = str; fn deref(&self) -> &str { &self.0 } }
impl std::fmt::Display for String {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result { f.write_str(&self.0) }
}
`;

const carpeta = mkdtempSync(join(tmpdir(), 'duenos-'));
const dice = PROGRAMAS.map((programa, cual) => {
  const [archivo, ejecutable] = [join(carpeta, `p${cual}.rs`), join(carpeta, `p${cual}`)];
  writeFileSync(archivo, PRELUDIO + programa);
  const compila = spawnSync('rustc', ['--edition', '2024', '-C', 'debuginfo=0', archivo, '-o', ejecutable], {
    encoding: 'utf8',
  });
  if (compila.status !== 0)
    throw new Error(`El programa ${cual} no compila:\n${programa}\n${compila.stderr}`);
  return spawnSync(ejecutable, { encoding: 'utf8' })
    .stdout.split('\n')
    .flatMap((linea) => (linea.startsWith('destruye ') ? [linea.slice('destruye '.length)] : []));
});
rmSync(carpeta, { recursive: true, force: true });
const version = spawnSync('rustc', ['--version'], { encoding: 'utf8' }).stdout.trim();
writeFileSync(
  new URL('realidad.json', import.meta.url),
  `${JSON.stringify({ version, destruyen: dice }, null, 2)}\n`,
);
process.stdout.write(`${PROGRAMAS.length} programas\n`);
