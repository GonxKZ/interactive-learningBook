#include <stdio.h>
#include <string.h>

[[gnu::noinline]]
void saluda(const char *nombre, size_t cuantos) {
    char hueco[16];
    memcpy(hueco, nombre, cuantos);
    printf("Hola, %.8s\n", hueco);
    fflush(stdout); // que salga ya, por si el programa muere
}

int main(void) {
    saluda("Una frase de cuarenta letras sin contar", 40);
    puts("saluda ha vuelto");
}
