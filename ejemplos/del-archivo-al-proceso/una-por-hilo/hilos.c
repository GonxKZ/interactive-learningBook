#include <threads.h>
#include "donde.h"

thread_local int mia = 5;
int comun = 5;

int mirar(void *quien) {
    int local = 0;
    mia++;
    comun++;
    const char *nombre = quien;
    printf("%s: mia vale %d y comun vale %d\n", nombre, mia, comun);
    donde("mia", &mia);
    donde("comun", &comun);
    donde("local", &local);
    char *hilo = __builtin_thread_pointer();
    printf("mia está a %ld bytes del puntero de hilo\n\n",
           (char *)&mia - hilo);
    return 0;
}

int main(void) {
    thrd_t otro;
    mirar("hilo principal");
    thrd_create(&otro, mirar, "otro hilo");
    thrd_join(otro, nullptr);
}
