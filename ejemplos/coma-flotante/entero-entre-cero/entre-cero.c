#include <stdio.h>

int main(int argc, char *argv[]) {
    (void)argv;
    double cero = argc - 1;
    fprintf(stderr, "con double: %g\n", 1 / cero);
    fprintf(stderr, "con int: %d\n", 1 / (argc - 1));
}
