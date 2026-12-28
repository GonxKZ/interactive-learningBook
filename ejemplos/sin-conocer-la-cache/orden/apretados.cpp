// Un millón de enteros de 4 bytes, sin nada más en los nodos. Líneas y
// páginas que toca una bajada al azar hasta el último piso.
#include "orden.hpp"
#include <print>
#include <set>

constexpr int VUELTAS = 20000;
std::mt19937 azar{7};

struct Tocados {
    double lineas = 0, paginas = 0;
    std::set<long> estas, esas;
    void toca(long byte) {
        estas.insert(byte / 64);
        esas.insert(byte / 4096);
    }
    void acaba() {
        lineas += double(estas.size()) / VUELTAS;
        paginas += double(esas.size()) / VUELTAS;
        estas.clear();
        esas.clear();
    }
};

Tocados de_dos_en_dos(std::string_view como, int alto) {
    auto orden = orden_de(como, alto);
    std::vector<long> casilla(orden.size() + 1);
    for (long donde = 0; unsigned nodo : orden) casilla[nodo] = donde++;
    Tocados tocados;
    for (int vuelta = 0; vuelta < VUELTAS; vuelta++) {
        for (unsigned nodo = 1; nodo < casilla.size();
             nodo = 2 * nodo + azar() % 2)
            tocados.toca(casilla[nodo] * 4);
        tocados.acaba();
    }
    return tocados;
}

// Nodos de `claves` enteros con un hijo más que claves, por pisos.
Tocados arbol_b(int claves, long cuantas) {
    long nodos = cuantas / claves;
    Tocados tocados;
    for (int vuelta = 0; vuelta < VUELTAS; vuelta++) {
        for (long nodo = 0; nodo < nodos;) {
            // Dentro del nodo, búsqueda dicotómica.
            int hijo = int(azar() % unsigned(claves + 1));
            for (int desde = 0, hasta = claves; desde < hasta;) {
                int medio = (desde + hasta) / 2;
                tocados.toca((nodo * claves + medio) * 4);
                if (hijo > medio) desde = medio + 1;
                else hasta = medio;
            }
            nodo = nodo * (claves + 1) + hijo + 1;
        }
        tocados.acaba();
    }
    return tocados;
}

int main() {
    std::println("{:24}líneas  páginas", "");
    auto di = [](std::string_view que, const Tocados& tocados) {
        std::println("{:24}{:6.1f} {:8.1f}", que, tocados.lineas,
                     tocados.paginas);
    };
    di("por pisos (Eytzinger)", de_dos_en_dos("pisos", 20));
    di("van Emde Boas", de_dos_en_dos("emde", 20));
    di("nodos de una línea", arbol_b(16, 1 << 20));
    di("nodos de una página", arbol_b(1024, 1 << 20));
}
