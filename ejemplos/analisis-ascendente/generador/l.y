/* La gramática de L. `si` y `para` llevan una condición, que es una
   expresión sin llaves de estructura. */
%%
programa : programa declaracion | ;
declaracion : 'estructura' nombre '{' campos '}'
            | 'fn' nombre firma bloque
            | 'regla' nombre firma bloque
            | 'sea' nombre con_tipo '=' expresion ';' ;
campos : | tipados | tipados ',' ;
tipados : tipado | tipados ',' tipado ;
tipado : nombre ':' tipo ;
firma : '(' campos ')' retorno ;
retorno : '->' tipo | ;
tipo : nombre | 'fn' '(' tipos ')' retorno ;
tipos : | lista_de_tipos ;
lista_de_tipos : tipo | lista_de_tipos ',' tipo ;
con_tipo : ':' tipo | ;
nombre : NOMBRE | 'y' | 'o' ;

bloque : '{' sentencias '}' ;
sentencias : sentencias sentencia | ;
sentencia : 'sea' nombre con_tipo '=' expresion ';'
          | 'var' nombre con_tipo '=' expresion ';'
          | nombre '=' expresion ';'
          | si
          | 'para' nombre 'en' c_expresion '..' c_expresion bloque
          | 'devuelve' ';'
          | 'devuelve' expresion ';'
          | expresion ';' ;
si : 'si' c_expresion bloque
   | 'si' c_expresion bloque 'sino' si
   | 'si' c_expresion bloque 'sino' bloque ;

argumentos : | lista_de_valores ;
lista_de_valores : expresion | lista_de_valores ',' expresion ;
campos_dados : '{' dados '}' ;
dados : | lista_de_dados | lista_de_dados ',' ;
lista_de_dados : dado | lista_de_dados ',' dado ;
dado : nombre ':' expresion ;

expresion : expresion 'o' conjuncion | conjuncion ;
conjuncion : conjuncion 'y' negacion | negacion ;
negacion : 'no' negacion | igualdad ;
igualdad : orden '==' orden | orden '!=' orden | orden ;
orden : suma '<' suma | suma '<=' suma
      | suma '>' suma | suma '>=' suma | suma ;
suma : suma '+' producto | suma '-' producto
     | suma '++' producto | producto ;
producto : producto '*' unario | producto '/' unario
         | producto '%' unario | unario ;
unario : '-' unario | sufijo ;
sufijo : sufijo '(' argumentos ')' | sufijo '.' nombre
       | sufijo 'con' campos_dados
       | primario ;
primario : ENTERO | REAL | TEXTO | 'cierto' | 'falso' | nombre
         | nombre campos_dados
         | '(' expresion ')' | 'fn' firma bloque ;

c_expresion : c_expresion 'o' c_conjuncion | c_conjuncion ;
c_conjuncion : c_conjuncion 'y' c_negacion | c_negacion ;
c_negacion : 'no' c_negacion | c_igualdad ;
c_igualdad : c_orden '==' c_orden | c_orden '!=' c_orden | c_orden ;
c_orden : c_suma '<' c_suma | c_suma '<=' c_suma
      | c_suma '>' c_suma | c_suma '>=' c_suma | c_suma ;
c_suma : c_suma '+' c_producto | c_suma '-' c_producto
     | c_suma '++' c_producto | c_producto ;
c_producto : c_producto '*' c_unario | c_producto '/' c_unario
         | c_producto '%' c_unario | c_unario ;
c_unario : '-' c_unario | c_sufijo ;
c_sufijo : c_sufijo '(' argumentos ')' | c_sufijo '.' nombre
       | c_primario ;
c_primario : ENTERO | REAL | TEXTO | 'cierto' | 'falso' | nombre
         | '(' expresion ')' | 'fn' firma bloque ;
%%
import { readFileSync } from 'node:fs';
const FORMAS =
  /#.*|(?<TEXTO>"(?:[^"\\\n]|\\.)*")|(?<REAL>\d[\d_]*\.\d[\d_]*(?:[eE][+-]?\d+)?)|(?<ENTERO>\d[\d_]*)|(?<NOMBRE>[\p{L}_][\p{L}\p{M}\d_]*)|(?<signo>->|\.\.|[=!<>]=|\+\+|\S)/gu;
const PROPIAS =
  /^(sea|var|fn|regla|estructura|si|sino|para|en|devuelve|cierto|falso|con|no|y|o)$/;
function* fichas(texto) {
  for (const { 0: trozo, groups } of texto.matchAll(FORMAS)) {
    const clase = Object.keys(groups).find((c) => groups[c] !== undefined);
    if (clase === undefined) continue; // un comentario
    if (clase === 'signo' || PROPIAS.test(trozo)) yield [`'${trozo}'`, trozo];
    else yield [clase, trozo];
  }
}
for (const archivo of process.argv.slice(2))
  try {
    analiza(fichas(readFileSync(archivo, 'utf8').normalize('NFC')));
    console.log(`${archivo}: es un programa de L`);
  } catch (error) {
    console.log(`${archivo}: ${error.message}`);
  }
