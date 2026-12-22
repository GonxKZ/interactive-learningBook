// El montón de glibc, preparado para que lo que se pida quede donde lo pondría uno recién estrenado.
#pragma once
#include <cstddef>
#include <cstdlib>

// Devuelve la dirección de lo primero que se pida después.
static const char* preparar_el_monton() {
    // La caché del hilo se crea con la primera liberación: véase pruebas/lab08/asignador.
    void* volatile antes = std::malloc(700);
    std::free(antes);
    antes = std::malloc(700);
    // El arranque de un programa estático deja huecos libres de varios tamaños. Se gastan todos.
    void* volatile ultimo = antes;
    for (std::size_t bytes = 24; bytes <= 1032; bytes += 16) {
        for (bool hueco = true; hueco;) {
            void* volatile trozo = std::malloc(bytes);
            hueco = trozo < ultimo;
            if (!hueco) ultimo = trozo;
        }
    }
    // Un trozo grande no cabe en la caché del hilo: al devolverlo se junta con la cima, y lo siguiente que
    // se pida quedará donde estaba él.
    void* volatile sonda = std::malloc(5000);
    const char* const origen = static_cast<char*>(sonda);
    std::free(sonda);
    return origen;
}
