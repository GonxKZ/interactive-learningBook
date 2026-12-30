/* `else` tiene menos fuerza que la regla corta, y el conflicto se
   resuelve reduciendo. */
%left else
%left CORTA
%%
S : if c S %prec CORTA
  | if c S else S
  | otra
  ;
