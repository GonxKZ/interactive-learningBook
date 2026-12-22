#include <stdio.h>

int main(void) {
    int impares = 0;
    for (int x = -3; x <= 3; x++) {
        if (x % 2 == 1) {
            impares++;
        }
    }
    printf("impares entre -3 y 3: %d\n", impares);
    printf("-7 / 2 = %d, -7 %% 2 = %d\n", -7 / 2, -7 % 2);
}
