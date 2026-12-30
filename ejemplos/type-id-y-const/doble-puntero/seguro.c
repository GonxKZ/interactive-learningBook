#include <stdio.h>

int main(void) {
    char letras[] = "hola";
    char *pc = letras;
    const char *const *pcc = &pc;
    printf("%s\n", *pcc);
}
