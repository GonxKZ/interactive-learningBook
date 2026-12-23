// Las ocho luces más cercanas de diez mil. ¿Hace falta ordenarlas todas?
#include <algorithm>
#include <functional>
#include <numeric>
#include <print>
#include <random>
#include <vector>

struct Luz { float lejos; int cual; };

long comparaciones = 0;
bool antes(const Luz& a, const Luz& b) {
    return ++comparaciones, a.lejos < b.lejos;
}

// region: insercion
// Buena cuando casi todo está ya en su sitio.
void ordena_lo_poco(std::vector<Luz>& v) {
    for (std::size_t i = 1; i < v.size(); ++i) {
        const Luz una = v[i];
        std::size_t k = i;
        for (; k > 0 && antes(una, v[k - 1]); --k) v[k] = v[k - 1];
        v[k] = una;
    }
}
// endregion

int main() {
    std::mt19937 azar{8};
    std::vector<Luz> luces(10'000);
    for (int i = 0; Luz& l : luces)
        l = {float(azar() % 1'000'000) / 1000, i++};
    std::vector<Luz> ayer = luces;
    std::ranges::sort(ayer, antes);
    // Desde ayer se han movido un poco, hasta diez centímetros.
    for (Luz& l : ayer) l.lejos += float(int(azar() % 201) - 100) / 1000;

    const auto prueba = [](const char* que, std::vector<Luz> v, auto ordena) {
        comparaciones = 0;
        ordena(v);
        const long hechas = comparaciones;
        int suma = 0;
        std::sort(v.begin(), v.begin() + 8, antes);
        for (int i = 0; i < 8; ++i) suma += v[std::size_t(i)].cual;
        std::println("{:<34}{:>9}{:>9}", que, hechas, suma);
    };
    std::println("{:<34}{:>9}{:>9}", "", "compara", "suma");
    prueba("ordenarlas todas", ayer,
           [](auto& v) { std::ranges::shuffle(v, std::mt19937{1});
                         comparaciones = 0;
                         std::ranges::sort(v, antes); });
    prueba("solo las ocho, en orden", ayer,
           [](auto& v) { std::ranges::shuffle(v, std::mt19937{1});
                         std::ranges::partial_sort(v, v.begin() + 8, antes); });
    prueba("solo las ocho, sin orden", ayer,
           [](auto& v) { std::ranges::shuffle(v, std::mt19937{1});
                         std::ranges::nth_element(v, v.begin() + 7, antes); });
    prueba("el orden de ayer, repasado", ayer,
           [](auto& v) { ordena_lo_poco(v); });
    prueba("sin nada de ayer, por inserción", ayer,
           [](auto& v) { std::ranges::shuffle(v, std::mt19937{1});
                         ordena_lo_poco(v); });
}
