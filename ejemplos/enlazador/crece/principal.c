#include <stdio.h>

extern int pasos_dados;
void cuenta(void);

int main(void) {
    cuenta();
    printf("pasos dados: %d\n", pasos_dados);
}
