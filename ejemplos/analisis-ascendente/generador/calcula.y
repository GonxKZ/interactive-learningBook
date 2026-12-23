%left '+' '-'
%left '*' '/'
%%
cuenta : cuenta '+' cuenta   { $$ = $1 + $3; }
       | cuenta '-' cuenta   { $$ = $1 - $3; }
       | cuenta '*' cuenta   { $$ = $1 * $3; }
       | cuenta '/' cuenta   { $$ = $1 / $3; }
       | '(' cuenta ')'      { $$ = $2; }
       | NUM
       ;
%%
// Las fichas de una cuenta, con su clase y su valor.
function* fichas(texto) {
  for (const [trozo] of texto.matchAll(/\d+|\S/g))
    if (/\d/.test(trozo)) yield ['NUM', Number(trozo)];
    else yield [`'${trozo}'`, trozo];
}
for (const texto of process.argv.slice(2))
  try {
    console.log(`${texto}  →  ${analiza(fichas(texto))}`);
  } catch (error) {
    console.log(`${texto}  →  ${error.message}`);
  }
