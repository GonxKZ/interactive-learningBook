#include <print>
#include <string>
#include <vector>

// region: camino
// En qué rama de cada `las_dos` está el programa ahora mismo.
struct Rama {
    int pareja;
    bool segunda;
};
using Camino = std::vector<Rama>;
Camino aqui;
int parejas = 0;

template <class F, class G>
void las_dos(F una, G otra) {
    aqui.push_back({++parejas, false});
    una();
    aqui.back().segunda = true;
    otra();
    aqui.pop_back();
}

// Podrían ir a la vez si se separan en las dos ramas de una pareja.
bool a_la_vez(const Camino& a, const Camino& b) {
    for (std::size_t k = 0; k < a.size() && k < b.size(); ++k) {
        if (a[k].pareja != b[k].pareja) return false;
        if (a[k].segunda != b[k].segunda) return true;
    }
    return false;
}
// endregion

// region: vigilada
struct Uso {
    Camino camino;
    bool escribe;
    std::string donde;
};

struct Vigilada {
    std::string nombre;
    long valor = 0;
    std::vector<Uso> usos = {};

    void apunta(bool escribe, std::string donde) {
        for (const Uso& u : usos)
            if ((u.escribe || escribe) && a_la_vez(u.camino, aqui))
                std::println("carrera en {}: «{}» con «{}»", nombre,
                             u.donde, donde);
        usos.push_back({aqui, escribe, donde});
    }
    long lee(std::string donde) {
        apunta(false, donde);
        return valor;
    }
    void pon(long nuevo, std::string donde) {
        apunta(true, donde);
        valor = nuevo;
    }
};
// endregion

int main() {
    // region: con-carrera
    Vigilada total{"total"};
    las_dos([&] { total.pon(total.lee("A lee") + 92, "A escribe"); },
            [&] { total.pon(total.lee("B lee") + 8, "B escribe"); });
    std::println("total = {}\n", total.valor);
    // endregion

    // region: sin-carrera
    Vigilada a{"a"}, b{"b"}, suma{"suma"};
    las_dos([&] { a.pon(92, "A"); }, [&] { b.pon(8, "B"); });
    suma.pon(a.lee("al final") + b.lee("al final"), "al final");
    std::println("suma = {}", suma.valor);
    // endregion
}
