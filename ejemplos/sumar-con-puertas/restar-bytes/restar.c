#include <stdio.h>

int main(void) {
    int no_caben = 0, avisos_malos = 0, restas_malas = 0;
    for (int a = -128; a <= 127; a++) {
        for (int b = -128; b <= 127; b++) {
            int acarreo = 1, anterior = 0, resultado = 0;
            for (int i = 0; i < 8; i++) {
                int x = (a >> i) & 1, y = ((b >> i) & 1) ^ 1;
                anterior = acarreo;
                resultado |= (x ^ y ^ anterior) << i;
                acarreo = (x & y) | (x & anterior) | (y & anterior);
            }
            if (resultado > 127) resultado -= 256;

            int no_cabe = a - b < -128 || a - b > 127;
            int aviso = anterior ^ acarreo;
            no_caben += no_cabe;
            if (aviso != no_cabe) avisos_malos++;
            if (!no_cabe && resultado != a - b) restas_malas++;
        }
    }
    printf("%d restas, %d no caben en ocho bits\n", 256 * 256, no_caben);
    printf("de las que caben, mal hechas: %d\n", restas_malas);
    printf("veces que el aviso se equivoca: %d\n", avisos_malos);
}
