%left '+' '-'
%left '*' '/'
%%
/* region: lineas */
lineas : lineas linea
       | /* nada */
       ;
linea  : ID '=' cuenta ';'  { console.log($1, 'vale', $3); }
       | error ';'          { console.log('    sigue detrás del ;'); }
       ;
/* endregion */
cuenta : cuenta '+' cuenta  { $$ = $1 + $3; }
       | cuenta '-' cuenta  { $$ = $1 - $3; }
       | cuenta '*' cuenta  { $$ = $1 * $3; }
       | cuenta '/' cuenta  { $$ = $1 / $3; }
       | '(' cuenta ')'     { $$ = $2; }
       | NUM
       ;
%%
function* fichas(texto) {
  for (const [trozo] of texto.matchAll(/\w+|\S/g))
    if (/\d/.test(trozo)) yield ['NUM', Number(trozo)];
    else yield [/\w/.test(trozo) ? 'ID' : `'${trozo}'`, trozo];
}
analiza(fichas(process.argv[2]));
