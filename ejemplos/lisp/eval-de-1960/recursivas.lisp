((LABEL FF (LAMBDA (X) (COND ((ATOM X) X) (T (FF (CAR X)))))) '((A . B) . C))
((LABEL APPEND (LAMBDA (X Y) (COND ((EQ X NIL) Y) (T (CONS (CAR X) (APPEND (CDR X) Y)))))) '(A B) '(C D E))
