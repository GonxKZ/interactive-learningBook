#include <stdint.h>
#include <stdio.h>

struct punto { int x, y; };

int main(void) {
    int cuantos = 3;
    printf("%d\n", cuantos);
    long long grande = 1LL << 40;       // más de 32 bits, seguro
    int cuadrados[cuantos];             // el tamaño, al ejecutar
    for (int i = 0; i < cuantos; i++)
        cuadrados[i] = i * i;
    struct punto p = { .y = 2, .x = 1 };
    struct punto *q = &(struct punto){ 5, 6 };
    uint16_t puerto = 65535;
    printf("%lld %d %d %d %d\n",
           grande, cuadrados[2], p.y, q->x, puerto);
}
