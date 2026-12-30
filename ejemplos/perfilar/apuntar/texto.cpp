#include "apuntes.hpp"
#include "letras.hpp"
#include <algorithm>
#include <cstdio>
#include <dlfcn.h>
#include <iterator>

std::uint64_t en_todo = ~0ull;

void fila(const char* funcion, std::uint64_t veces, std::uint64_t gastado) {
    double por_letra = double(gastado) / std::size(texto);
    double parte = 100 * double(gastado) / en_todo;
    std::printf("%-15s %7lu %10.1f %8.0f %%\n", funcion, veces, por_letra, parte);
}

int main() {
    fijar();
    for (int i = 0; char& c : texto) c = "hola que tal "[i++ % 13];

    // Trescientas veces, y se queda con la que menos ha tardado.
    std::uint64_t en_vocales = 0, en_resumen = 0;
    Apunte mejores[8];
    for (int vez = 0; vez < 300; vez++) {
        std::ranges::fill(apuntes, Apunte{});
        std::uint64_t antes = ciclos();
        usar(contar_vocales());
        std::uint64_t entre = ciclos();
        usar(resumir());
        std::uint64_t despues = ciclos();
        if (despues - antes >= en_todo) continue;
        en_todo = despues - antes;
        en_vocales = entre - antes;
        en_resumen = despues - entre;
        std::ranges::copy(apuntes, mejores);
    }

    std::puts("                  veces  por letra    del total");
    if (!mejores[0].funcion) {  // nadie ha apuntado nada
        fila("contar_vocales", 1, en_vocales);
        fila("resumir", 1, en_resumen);
    }
    for (Apunte& uno : mejores) {
        Dl_info quien;
        if (uno.funcion && dladdr(uno.funcion, &quien))
            fila(quien.dli_sname, uno.veces, uno.gastado);
    }
}
