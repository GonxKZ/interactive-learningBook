#include <print>

// region: marco
struct marco_de_pares {
    void (*seguir)(marco_de_pares *);  // nulo cuando ha acabado
    int actual;                        // lo que en la otra guardaba la promesa
    int hasta;                         // el parámetro, copiado
    int n;                             // la variable del bucle
    int parada;                        // por dónde iba
};
// endregion

// region: seguir
void sigue_pares(marco_de_pares *m) {
    switch (m->parada) {
    case 0: goto empezar;
    case 1: goto despues_del_yield;
    }
empezar:
    for (m->n = 0; m->n <= m->hasta; m->n += 2) {
        m->actual = m->n;
        m->parada = 1;
        return;
    despues_del_yield:;
    }
    m->seguir = nullptr;
}

marco_de_pares *pares(int hasta) { return new marco_de_pares{sigue_pares, 0, hasta, 0, 0}; }
// endregion

// region: principal
int main() {
    marco_de_pares *m = pares(6);
    for (m->seguir(m); m->seguir != nullptr; m->seguir(m)) std::print("{} ", m->actual);
    std::println("");
    delete m;
}
// endregion
