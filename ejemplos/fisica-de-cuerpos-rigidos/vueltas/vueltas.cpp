// Cuántas vueltas hacen falta para que todos los contactos estén a menos de un 5 % de su valor.
#include <cmath>
#include <print>
#include "pila.hpp"

// region: contar
int vueltas_hasta_el_95(std::vector<Disco> pila) {
    for (Disco& d : pila) d.v -= G * H;
    for (int k = 1;; ++k) {
        for (int i = 0; i < std::ssize(pila); ++i) resolver(pila, i);
        bool bien = true;
        double encima = 0;
        for (int i = std::ssize(pila) - 1; i >= 0; --i) {
            encima += 1 / pila[i].w;
            double exacto = encima * G * H;
            bien = bien && std::abs(pila[i].suma - exacto) <= 0.05 * exacto;
        }
        if (bien) return k;
    }
}
// endregion

int main() {
    std::println("discos iguales    vueltas");
    for (int n : {1, 2, 4, 8, 16, 32})
        std::println("{:14}{:11}", n, vueltas_hasta_el_95(apilar(n)));

    std::println("\nel de arriba pesa    vueltas    3 r + 2");
    for (double r : {0.5, 1.0, 2.0, 2.8, 5.0, 10.0, 100.0}) {
        std::vector<Disco> dos = apilar(2);
        dos[1].w = 1 / r;
        std::println("{:12} veces{:11}{:11.1f}", r, vueltas_hasta_el_95(dos), 3 * r + 2);
    }
}
