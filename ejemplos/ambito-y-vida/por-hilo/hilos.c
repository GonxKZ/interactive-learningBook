#include <stdio.h>
#include <threads.h>

thread_local int cuenta = 0;

int trabajar(void *quien) {
    for (int i = 0; i < 1000; i++) cuenta++;
    printf("%s: cuenta = %d\n", (const char *)quien, cuenta);
    return 0;
}

int main(void) {
    thrd_t a, b;
    if (thrd_create(&a, trabajar, "hilo A") != thrd_success) return 1;
    thrd_join(a, nullptr);
    if (thrd_create(&b, trabajar, "hilo B") != thrd_success) return 1;
    thrd_join(b, nullptr);
    printf("hilo principal: cuenta = %d\n", cuenta);
}
