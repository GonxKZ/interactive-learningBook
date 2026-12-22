#include <stdatomic.h>
#include <stdio.h>
#include <threads.h>

// region: pulsar
void pulsar(void) {
    static thread_local int mias = 0;
    static atomic_int todas = 0;
    mias++;
    int total = atomic_fetch_add(&todas, 1) + 1;
    printf("este hilo: %d, en total: %d\n", mias, total);
}
// endregion

static int otro_hilo(void *) {
    pulsar();
    pulsar();
    return 0;
}

int main(void) {
    thrd_t hilo;
    if (thrd_create(&hilo, otro_hilo, nullptr) != thrd_success) return 1;
    thrd_join(hilo, nullptr);
    pulsar();
}
