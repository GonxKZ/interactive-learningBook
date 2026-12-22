#include <stdio.h>

int doble(int x) { return 2 * x; }

int main(void) {
    unsigned char *bytes = (unsigned char *)doble;

    printf("doble(21) = %d\n", doble(21));
    printf("sus bytes:");
    for (int i = 0; i < 8; i++)
        printf(" %02x", bytes[i]);
    printf("\n");
    fflush(stdout);

    bytes[7] = 0x90;
    printf("doble(21) = %d\n", doble(21));
    return 0;
}
