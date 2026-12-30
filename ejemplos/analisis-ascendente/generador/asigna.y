/* Lo que hay a los lados de un `=` en C, muy recortado. `L` es algo que
   tiene dirección y `R`, cualquier valor. */
%%
S : L '=' R | R ;
L : '*' R | id ;
R : L ;
