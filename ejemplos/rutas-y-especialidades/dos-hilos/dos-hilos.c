#include <stdio.h>
#include <threads.h>

extern int listo;
int cuenta(void);

static int avisa(void *) {
    thrd_sleep(&(struct timespec){ .tv_nsec = 100'000'000 }, NULL);
    listo = 1;
    return 0;
}

int main(void) {
    thrd_t otro;
    thrd_create(&otro, avisa, NULL);
    cuenta();
    thrd_join(otro, NULL);
    puts("ha acabado");
}
