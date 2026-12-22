#include <stdio.h>

struct despues {
    unsigned long rcx, r11, rdx, vuelta;
};
void llamar(struct despues *donde); // en llamar.s

int main(void) {
    struct despues d;
    llamar(&d);
    printf("rdx valía 7 y vale %lu\n", d.rdx);
    if (d.rcx == d.vuelta) printf("rcx valía 7 y es la dirección de «vuelta»\n");
    printf("r11 valía 7 y vale 0x%lx\n", d.r11);
}
