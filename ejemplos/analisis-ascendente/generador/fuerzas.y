%left '+'
%left '*'
%%
E : E '+' E | E '*' E | '(' E ')' | id ;
