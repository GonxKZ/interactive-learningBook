#include <print>
#include <span>
#include <vector>

// region: dobles
// Suma los dobles. Trabaja con su copia para no tocar lo de quien llama.
template <class T>
double suma_de_dobles(T datos) {
    double suma = 0;
    for (auto& x : datos) {
        x *= 2;
        suma += x;
    }
    return suma;
}
// endregion

int main() {
    // region: llamar
    std::vector<double> v{1, 2, 3};
    std::println("con el vector   {}, y queda {} {} {}", suma_de_dobles(v), v[0], v[1], v[2]);

    const std::span<double> vista{v};
    std::println("otra vez        {}", suma_de_dobles(v));
    std::println("con la vista    {}", suma_de_dobles(vista));
    std::println("otra vez        {}", suma_de_dobles(v));
    // endregion
}
