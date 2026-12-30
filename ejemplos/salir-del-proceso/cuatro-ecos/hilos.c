#include <pthread.h>
#include "red.h"

// region: servir
void *atender(void *cual) {
    int cliente = (int)(long)cual;
    char trozo[LARGO];
    ssize_t n;
    while ((n = read(cliente, trozo, LARGO)) > 0) write(cliente, trozo, n);
    close(cliente);
    return nullptr;
}
// endregion

int main(void) {
    int puerta = abrir_puerta();
    pthread_t hilo[CLIENTES];
    for (int i = 0; i < CLIENTES; i++) {
        long cliente = accept(puerta, nullptr, nullptr);
        pthread_create(&hilo[i], nullptr, atender, (void *)cliente);
    }
    for (int i = 0; i < CLIENTES; i++) pthread_join(hilo[i], nullptr);
}
