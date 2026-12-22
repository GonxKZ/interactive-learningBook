#include <limits.h>
#include <stdio.h>

int main(void) {
    printf("-2147483648 ocupa %zu bytes\n", sizeof(-2147483648));
    printf("INT_MIN ocupa     %zu bytes\n", sizeof(INT_MIN));
    printf("¿son iguales? %s\n", -2147483648 == INT_MIN ? "sí" : "no");
    printf("¿0x80000000 > 0? %s\n", 0x80000000 > 0 ? "sí" : "no");
}
