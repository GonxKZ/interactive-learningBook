// Pide y libera trozos con el malloc de la máquina y escribe dónde ha quedado cada uno.
// Cada caso corre en su propio proceso, con el montón recién estrenado.
#include <sys/wait.h>
#include <unistd.h>

#include <cstdint>
#include <cstdio>
#include <cstdlib>

#include "casos.hpp"  // Orden { int pide; int libera; }, Caso { int primera; int cuantas; }, CASOS, ORDENES

static char* trozos[MAXIMO_DE_ORDENES];

static void hacer(const Caso& caso) {
    // glibc 2.43 no reserva la caché del hilo hasta que se libera algo que quepa en ella, y la pone en
    // medio de lo que haya. Cualquier programa ha liberado algo antes de llegar a su estructura, así que se
    // hace aquí. Luego se vuelve a pedir lo mismo, para que la caché empiece vacía.
    void* volatile antes = std::malloc(700);  // volatile: si no, el compilador quita la pareja entera
    std::free(antes);
    antes = std::malloc(700);
    int pedidos = 0;
    for (int k = caso.primera; k < caso.primera + caso.cuantas; ++k) {
        if (ORDENES[k].pide >= 0) {
            trozos[pedidos++] = static_cast<char*>(std::malloc(ORDENES[k].pide));
        } else {
            std::free(trozos[ORDENES[k].libera]);
        }
    }
    static char texto[MAXIMO_DE_ORDENES * 12];
    int largo = 0;
    for (int k = 0; k < pedidos; ++k)
        largo += std::snprintf(texto + largo, sizeof texto - largo, "%ld ", static_cast<long>(trozos[k] - trozos[0]));
    texto[largo - 1] = '\n';
    if (write(1, texto, largo) != largo) _exit(1);
}

int main() {
    for (const Caso& caso : CASOS) {
        const pid_t hijo = fork();
        if (hijo == 0) {
            hacer(caso);
            _exit(0);
        }
        int estado = 0;
        waitpid(hijo, &estado, 0);
        if (estado != 0) return 1;
    }
}
