#include <algorithm>
#include <iostream>
#include <string>

#include "heapsort.hpp"

// region: tareas
struct Tarea {
    int prioridad;
    std::string nombre;
    friend bool operator<(const Tarea& a, const Tarea& b) { return a.prioridad < b.prioridad; }
};
// endregion

static void ensenar(const char* que, const std::vector<Tarea>& v) {
    std::cout << que;
    for (const Tarea& t : v) std::cout << "  " << t.prioridad << ' ' << t.nombre;
    std::cout << '\n';
}

int main() {
    // region: probar
    const std::vector<Tarea> llegan{{2, "ana"}, {1, "bruno"}, {2, "carla"}, {1, "david"}, {2, "eva"}};
    std::vector<Tarea> a = llegan, b = llegan;
    heapsort(a);
    std::stable_sort(b.begin(), b.end());
    // endregion
    ensenar("como llegan      ", llegan);
    ensenar("heapsort         ", a);
    ensenar("std::stable_sort ", b);
}
