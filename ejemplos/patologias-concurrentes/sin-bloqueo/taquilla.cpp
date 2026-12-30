// Mil asientos, cuatro taquillas. Cada función de `Sala` está bien
// protegida, y aun así se venden asientos que no hay.
#include <algorithm>
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// region: sala
class Sala {
    mutable std::mutex cerrojo;
    int libres = 1000;

  public:
    bool quedan() const {
        std::lock_guard dentro{cerrojo};
        return libres > 0;
    }
    void vende() {
        std::lock_guard dentro{cerrojo};
        libres--;
    }
    // endregion
    // region: junta
    bool vende_si_queda() {
        std::lock_guard dentro{cerrojo};
        if (libres == 0) return false;
        libres--;
        return true;
    }
    // endregion
    int sobran() const { return libres; }
};

void vende_todo(Sala& sala) {
#ifdef JUNTA
    while (sala.vende_si_queda()) {}
#else
    // region: taquilla
    while (sala.quedan()) sala.vende();
    // endregion
#endif
}

int main() {
    int mal = 0, peor = 0;
    for (int dia = 0; dia < 1000; dia++) {
        Sala sala;
        {
            std::vector<std::jthread> taquillas;
            for (int t = 0; t < 4; t++)
                taquillas.emplace_back([&] { vende_todo(sala); });
        }
        mal += sala.sobran() < 0;
        peor = std::min(peor, sala.sobran());
    }
    std::println("de mil días, con asientos vendidos de más: {}", mal);
    std::println("asientos libres al acabar el peor día: {}", peor);
}
