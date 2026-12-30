%left '+' '-'
%left '*' '/'
%%
cuenta : cuenta '+' cuenta  { pon('suma'); }
       | cuenta '-' cuenta  { pon('resta'); }
       | cuenta '*' cuenta  { pon('multiplica'); }
       | cuenta '/' cuenta  { pon('divide'); }
       | '(' cuenta ')'
       | NUM                { pon(`apila ${$1}`); }
       ;
%%
const pon = (orden) => console.log(orden);
function* fichas(texto) {
  for (const [trozo] of texto.matchAll(/\d+|\S/g))
    if (/\d/.test(trozo)) yield ['NUM', Number(trozo)];
    else yield [`'${trozo}'`, trozo];
}
analiza(fichas(process.argv[2]));
