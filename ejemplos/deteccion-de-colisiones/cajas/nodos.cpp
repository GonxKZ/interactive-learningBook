#include <bit>
#include <memory>
#include <print>
#include <set>

#include "arbol.hpp"

// region: punteros
struct NodoConPunteros {
    Caja caja;
    void* objeto;
    NodoConPunteros* padre;
    NodoConPunteros* hijo1;
    NodoConPunteros* hijo2;
    bool esHoja;
};
// endregion

// region: cajas-juntas
// Las cajas de los dos hijos, en el padre. Una línea de caché justa.
struct Pareja {
    Caja cajas[2];
    int hijos[2];  // negativo si es una hoja, y entonces dice qué cosa es
    int padre;
    int suelto;
};
// endregion

std::size_t enKb(std::size_t bytes) { return (bytes + 500) / 1000; }

int main() {
    std::println("con índices:        {} bytes", sizeof(Nodo));
    std::println("con punteros:       {} bytes", sizeof(NodoConPunteros));
    std::println("dos cajas por nodo: {} bytes, {} por cosa", sizeof(Pareja),
                 sizeof(Pareja));

    const std::vector<Caja> cajas = barrio(9000, 1);
    Arbol a;
    for (int i = 0; i < static_cast<int>(cajas.size()); ++i)
        a.insertar(i, cajas[static_cast<std::size_t>(i)], true);
    const int n = static_cast<int>(a.nodos.size());
    std::println("el árbol de 9000:   {} kB, {} kB y {} kB",
                 enKb(static_cast<std::size_t>(n) * sizeof(Nodo)),
                 enKb(static_cast<std::size_t>(n) * sizeof(NodoConPunteros)),
                 enKb(8999 * sizeof(Pareja)));

    // La rejilla de casillas de un metro, con sus 32 574 apuntes.
    constexpr std::size_t casillas = 201 * 201, apuntes = 32574;
    std::println("rejilla, un vector por casilla: {} kB",
                 enKb(casillas * sizeof(std::vector<int>) + apuntes * sizeof(int)));
    std::println("rejilla, todo en dos arrays:    {} kB",
                 enKb((casillas + 1) * sizeof(int) + apuntes * sizeof(int)));

    // Dónde queda cada nodo si se guardan en el orden en que se visitan.
    std::vector<int> enProfundidad(static_cast<std::size_t>(n));
    std::vector<int> pila{a.raiz};
    for (int sitio = 0; !pila.empty(); ++sitio) {
        const int i = pila.back();
        pila.pop_back();
        enProfundidad[static_cast<std::size_t>(i)] = sitio;
        if (a.en(i).esHoja) continue;
        pila.push_back(a.en(i).hijo1);
        pila.push_back(a.en(i).hijo2);
    }

    // region: lineas
    // Cuántas líneas de 64 bytes toca cada consulta, según dónde esté cada nodo.
    const auto lineas = [&](std::size_t bytes, auto direccion, bool enElPadre) {
        long total = 0;
        for (const Caja& caja : cajas) {
            std::set<std::size_t> tocadas;
            std::vector<int> porVer{a.raiz};
            while (!porVer.empty()) {
                const int i = porVer.back();
                porVer.pop_back();
                const Nodo& nodo = a.en(i);
                // Si la caja del hijo está en el padre, la hoja no se toca.
                if (!enElPadre || !nodo.esHoja) {
                    const std::size_t byte = direccion(i);
                    if (!enElPadre || solapan(nodo.caja, caja))
                        for (std::size_t l = byte / 64;
                             l <= (byte + bytes - 1) / 64; ++l)
                            tocadas.insert(l);
                }
                if (nodo.esHoja || !solapan(nodo.caja, caja)) continue;
                porVer.push_back(nodo.hijo1);
                porVer.push_back(nodo.hijo2);
            }
            total += static_cast<long>(tocadas.size());
        }
        return static_cast<double>(total) / static_cast<double>(cajas.size());
    };
    // endregion
    // Los nodos con punteros se piden de verdad, uno a uno, según llegan.
    std::vector<std::unique_ptr<NodoConPunteros>> sueltos;
    for (int i = 0; i < n; ++i) sueltos.push_back(std::make_unique<NodoConPunteros>());
    const auto conNew = [&](int i) {
        return std::bit_cast<std::size_t>(sueltos[static_cast<std::size_t>(i)].get());
    };
    const auto alLlegar = [](std::size_t bytes) {
        return [bytes](int i) { return static_cast<std::size_t>(i) * bytes; };
    };
    const auto ordenado = [&](int i) {
        return sizeof(Nodo) * static_cast<std::size_t>(
                                  enProfundidad[static_cast<std::size_t>(i)]);
    };
    std::println("líneas de caché que toca cada consulta");
    std::println("  punteros, pedidos con new:  {:.1f}",
                 lineas(sizeof(NodoConPunteros), conNew, false));
    std::println("  punteros, en un array:      {:.1f}",
                 lineas(sizeof(NodoConPunteros), alLlegar(sizeof(NodoConPunteros)),
                        false));
    std::println("  índices, según llegan:      {:.1f}",
                 lineas(sizeof(Nodo), alLlegar(sizeof(Nodo)), false));
    std::println("  índices, en profundidad:    {:.1f}",
                 lineas(sizeof(Nodo), ordenado, false));
    std::println("  dos cajas, según llegan:    {:.1f}",
                 lineas(sizeof(Pareja), alLlegar(sizeof(Pareja)), true));
}
