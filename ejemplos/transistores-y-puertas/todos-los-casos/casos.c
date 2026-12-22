#include <stdio.h>

int main(void) {
    int distintos = 0;
    printf(" a b | NO (a Y b) | (NO a) O (NO b)\n");
    for (int a = 0; a <= 1; a++) {
        for (int b = 0; b <= 1; b++) {
            int juntos = !(a && b);
            int separados = !a || !b;
            printf(" %d %d |      %d     |       %d\n", a, b, juntos, separados);
            if (juntos != separados) distintos++;
        }
    }
    printf("casos en los que no coinciden: %d\n", distintos);
}
