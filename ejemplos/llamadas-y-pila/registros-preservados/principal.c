#include <stdio.h>

void LLAMADA(void);

int main(void) {
    for (int i = 1; i <= 3; i++) {
        LLAMADA();
        printf("vuelta %d\n", i);
    }
}
