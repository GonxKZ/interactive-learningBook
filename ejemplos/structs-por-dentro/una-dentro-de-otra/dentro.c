#include <stddef.h>
#include <stdio.h>

struct punto { double x; char color; };
struct marcado { struct punto punto; char marca; };
struct suelto { double x; char color; char marca; };

int main(void) {
    printf("punto:   %zu bytes\n", sizeof(struct punto));
    printf("marcado: %zu bytes, con marca en %zu\n",
           sizeof(struct marcado), offsetof(struct marcado, marca));
    printf("suelto:  %zu bytes, con marca en %zu\n",
           sizeof(struct suelto), offsetof(struct suelto, marca));
}
