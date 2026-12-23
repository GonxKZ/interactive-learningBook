#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

struct medida {
    char tipo;
    int64_t valor;
    char unidad;
};

struct ordenada {
    int64_t valor;
    char tipo;
    char unidad;
};

int main(void) {
    printf("medida ocupa %zu bytes\n", sizeof(struct medida));
    printf("tipo empieza en el %zu, ", offsetof(struct medida, tipo));
    printf("valor en el %zu y ", offsetof(struct medida, valor));
    printf("unidad en el %zu\n", offsetof(struct medida, unidad));
    printf("ordenada ocupa %zu bytes\n", sizeof(struct ordenada));
}
