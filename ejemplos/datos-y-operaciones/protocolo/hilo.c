#include "mensajes.h"
#include <pthread.h>
#include <unistd.h>

struct extremo { int numero, lectura, escritura; };

// region: atender
static void *atender(void *dato) {
    const struct extremo *e = dato;
    char cifra, texto[9];
    while (read(e->lectura, &cifra, 1) == 1) {
        int letras = cifra - '0';
        for (int i = 0; i < letras; i++)
            if (read(e->lectura, &texto[i], 1) != 1) return nullptr;
        entregar(e->numero, texto, letras);
    }
    return nullptr;
}
// endregion

// region: main
int main(void) {
    struct extremo e[2];
    pthread_t hilo[2];
    for (int i = 0; i < 2; i++) {
        int tubo[2];
        if (pipe(tubo) == -1) return 1;
        e[i] = (struct extremo){.numero = i, .lectura = tubo[0], .escritura = tubo[1]};
        pthread_create(&hilo[i], nullptr, atender, &e[i]);
    }
    const char *a = "4hola3sol", *b = "2no5adios";
    for (int i = 0; a[i] != '\0'; i++) {
        if (write(e[0].escritura, &a[i], 1) != 1) return 1;
        usleep(20000);
        if (write(e[1].escritura, &b[i], 1) != 1) return 1;
        usleep(20000);
    }
    for (int i = 0; i < 2; i++) {
        close(e[i].escritura);
        pthread_join(hilo[i], nullptr);
    }
}
// endregion
