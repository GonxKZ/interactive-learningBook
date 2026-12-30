((LABEL D (LAMBDA (E)
   (COND ((ATOM E) (COND ((EQ E 'X) '1) (T '0)))
         ((EQ (CAR E) 'PLUS)
          (LIST 'PLUS (D (CAR (CDR E))) (D (CAR (CDR (CDR E))))))
         (T
          (LIST 'PLUS (LIST 'TIMES (D (CAR (CDR E))) (CAR (CDR (CDR E))))
                      (LIST 'TIMES (CAR (CDR E)) (D (CAR (CDR (CDR E))))))))))
 '(PLUS (TIMES X X) (TIMES 3 X)))
