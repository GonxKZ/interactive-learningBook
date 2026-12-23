%left     'o'
%left     'y'
%right    'no'
%nonassoc '==' '!='
%nonassoc '<' '<=' '>' '>='
%left     '+' '-' '++'
%left     '*' '/' '%'
%right    MENOS
%left     '(' '.' 'con'
%%
e : e 'o' e | e 'y' e | 'no' e
  | e '==' e | e '!=' e
  | e '<' e | e '<=' e | e '>' e | e '>=' e
  | e '+' e | e '-' e | e '++' e
  | e '*' e | e '/' e | e '%' e
  | '-' e %prec MENOS
  | e '(' valores ')' | e '.' NOMBRE | e 'con' '{' campos '}'
  | ENTERO | REAL | TEXTO | NOMBRE | NOMBRE '{' campos '}'
  | '(' e ')'
  ;
valores : | varios ;
varios  : e | varios ',' e ;
campos  : | muchos | muchos ',' ;
muchos  : NOMBRE ':' e | muchos ',' NOMBRE ':' e ;
