#include <stdio.h>

int main(int argc, char *argv[]) {
    (void)argv;
    float grande = 100000000 * argc, uno = argc;
    printf("(100000000 + 1) - 100000000 = %g\n", (grande + uno) - grande);
}
