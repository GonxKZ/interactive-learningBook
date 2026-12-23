((LABEL TESTR (LAMBDA (X P F U)
   (COND ((P X) (F X))
         ((ATOM X) (U))
         (T (TESTR (CDR X) P F
              (COMO (LAMBDA () (TESTR (CAR X) P F U))))))))
 'DATO
 '(LAMBDA (S) (EQ S 'C))
 '(LAMBDA (S) (CONS 'ESTA S))
 '(LAMBDA () 'NO-ESTA))
