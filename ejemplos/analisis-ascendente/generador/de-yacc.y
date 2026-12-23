/* Una gramática de Yacc, sin los puntos y coma del final de las reglas,
   que son opcionales. */
%%
reglas : reglas regla | ;
regla  : ID ':' partes ;
partes : partes ID | ;
