#include <stdio.h>

unsigned long escribe_al(unsigned long);
unsigned long escribe_ax(unsigned long);
unsigned long escribe_eax(unsigned long);

int main(void) {
    unsigned long unos = 0xffffffffffffffff;
    printf("al:  %016lx\n", escribe_al(unos));
    printf("ax:  %016lx\n", escribe_ax(unos));
    printf("eax: %016lx\n", escribe_eax(unos));
}
