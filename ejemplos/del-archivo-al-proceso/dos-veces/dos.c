#include "donde.h"

const int siete = 7;

int main(void) {
    const int *otra = (const int *)((unsigned long)&siete + 4096);
    donde("siete", &siete);
    donde("otra", otra);
    printf("siete vale %d y otra vale %d\n", siete, *otra);
}
