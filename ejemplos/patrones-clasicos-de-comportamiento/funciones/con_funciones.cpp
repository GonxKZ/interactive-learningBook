#include <algorithm>
#include <functional>
#include <map>
#include <print>
#include <string>
#include <vector>

struct Capa {
    std::string nombre;
    int pixeles;
};

// region: plantilla
template <class Linea>
void escribe(const std::vector<Capa>& capas, Linea linea) {
    for (const Capa& c : capas) std::print("{} ", std::invoke(linea, c));
    std::println("");
}
// endregion

int main() {
    std::vector<Capa> capas{{"fondo", 900}, {"cielo", 400}, {"mar", 650}};
    // region: botones
    std::map<char, std::function<void()>> botones;
    botones['n'] = [&] { std::ranges::sort(capas, {}, &Capa::nombre); };
    botones['p'] = [&] {
        std::ranges::sort(capas, std::ranges::greater{}, &Capa::pixeles);
    };
    botones['q'] = [&] { capas.pop_back(); };
    // endregion
    for (const char tecla : {'n', 'p', 'q'}) {
        botones.at(tecla)();
        // region: escribir
        escribe(capas, &Capa::nombre);
        escribe(capas, [](const Capa& c) {
            return std::format("{}:{}", c.nombre, c.pixeles);
        });
        // endregion
    }
}
