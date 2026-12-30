#include <pthread.h>

#include <cstring>
#include <print>

#include "turnos.hpp"

pthread_mutex_t cerrojo;
int dentro = 0;

void dice(const char* que, int error) {
    std::println("  {}: {}", que, error == 0 ? "bien" : std::strerror(error));
}

// region: trabajos
extern Fibra uno, dos;

void trabajo_uno() {
    dice("uno lo coge", pthread_mutex_lock(&cerrojo));
    ++dentro;
    uno.ceder();  // espera a otros trabajos con el cerrojo cogido
    --dentro;
    dice("uno lo suelta", pthread_mutex_unlock(&cerrojo));
    uno.ceder();
}

void trabajo_dos() {
    int error = pthread_mutex_lock(&cerrojo);
    dice("dos lo coge", error);
    if (error == 0) std::println("  hay {} dentro", dentro + 1);
    dos.ceder();
}
// endregion

Fibra uno{trabajo_uno}, dos{trabajo_dos};

int main(int argc, char** argv) {
    bool recursivo = argc > 1 && std::strcmp(argv[1], "recursivo") == 0;
    pthread_mutexattr_t como;
    pthread_mutexattr_init(&como);
    pthread_mutexattr_settype(&como, recursivo ? PTHREAD_MUTEX_RECURSIVE
                                               : PTHREAD_MUTEX_ERRORCHECK);
    pthread_mutex_init(&cerrojo, &como);

    std::println("en el mismo hilo");
    uno.seguir();
    dos.seguir();
    std::println("el trabajo uno sigue en otro hilo");
    en_otro_hilo([] { uno.seguir(); });
}
