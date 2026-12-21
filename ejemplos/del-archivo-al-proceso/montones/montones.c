#include <stdlib.h>
#include <threads.h>
#include "donde.h"

int pedir(void *quien) {
    char *poca = malloc(16);
    poca[0] = 'x';
    donde(quien, poca);
    free(poca);
    return 0;
}

int main(void) {
    char *mucha = malloc(1024 * 1024);
    mucha[0] = 'x';
    donde("1 MiB", mucha);
    pedir("16 bytes");
    thrd_t otro;
    thrd_create(&otro, pedir, "en otro");
    thrd_join(otro, nullptr);
    free(mucha);
}
