// node emite.ts programa.l [--solo f]   el módulo entero o la función f
import { readFileSync } from 'node:fs';
import { leer } from './leer.ts';

const { emite }: typeof import('./emisor.ts') = await import(
  `./${process.env['EMISOR'] ?? 'emisor.ts'}`
);
const [archivo = '', solo, cual = ''] = process.argv.slice(2);
const programa = emite(leer(readFileSync(archivo, 'utf8')));

if (solo === '--solo') {
  const desde = programa.indexOf(`@f.${cual}(ptr %l.entorno`);
  const principio = programa.lastIndexOf('define', desde);
  console.log(
    programa.slice(principio, programa.indexOf('\n}', desde) + 2),
  );
} else {
  console.log(`${readFileSync('preludio.ll', 'utf8')}
${programa}

define i32 @main() {
  %fallo = call i32 @l_ejecuta(ptr @l.carga, ptr @f.principal)
  ret i32 %fallo
}`);
}
