#include <stddef.h>
#include <stdio.h>

#define HUECOS 300

void vaciar_el_resto(int ocupados) {
    size_t libres = HUECOS - ocupados;
    printf("ocupados %d, borraría %zu\n", ocupados, libres);
}

int main(void) {
    vaciar_el_resto(120);
    vaciar_el_resto(300);
    vaciar_el_resto(301);
}
