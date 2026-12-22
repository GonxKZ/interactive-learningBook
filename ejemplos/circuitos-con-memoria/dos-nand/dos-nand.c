#include <stdio.h>

int q = 0, q_barra = 1;

int nand(int a, int b) { return !(a && b); }

void pon(int s, int r) {
    printf("mandos %d %d   Q:", s, r);
    for (int paso = 0; paso < 6; paso++) {
        int nueva_q = nand(s, q_barra);
        q_barra = nand(r, q);
        q = nueva_q;
        printf(" %d", q);
    }
    printf("\n");
}

int main(void) {
    pon(0, 1);
    pon(1, 1);
    pon(1, 0);
    pon(1, 1);
    pon(0, 0);
    pon(1, 1);
    return 0;
}
