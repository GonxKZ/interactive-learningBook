#include <stdio.h>

int main(void) {
    float valores[] = {0.1f, 1000.5f, 70000, 1e-8f};
    printf("      float      binary16      bfloat16\n");
    for (int i = 0; i < 4; i++) {
        _Float16 medio = valores[i];
        __bf16 cerebro = valores[i];
        printf("%11g %13.9g %13.9g\n", valores[i], (float)medio, (float)cerebro);
    }
}
