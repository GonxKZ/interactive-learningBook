#include <stdio.h>
#include <stdio_ext.h>

int main(void) {
    printf("hola\n");
    fprintf(stderr, "quedan %zu bytes sin escribir\n", __fpending(stdout));
    return 0;
}
