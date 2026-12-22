#include <stdio.h>

int main(void) {
    float cuenta = 0;
    for (int i = 0; i < 20000000; i++) cuenta = cuenta + 1;
    printf("%.0f\n", cuenta);
}
