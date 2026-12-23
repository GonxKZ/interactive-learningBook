#include <algorithm>
#include <chrono>
#include <cstdlib>
#include <print>
#include <random>
#include <vector>

struct Ficha {
    int clave;
    char resto[60];
};

int clave(int x) { return x; }
double clave(double x) { return x; }
int clave(Ficha const& f) { return f.clave; }

template <typename T>
int comparar(void const* a, void const* b) {
    auto x = clave(*static_cast<T const*>(a)), y = clave(*static_cast<T const*>(b));
    return (x > y) - (x < y);
}

template <typename T, typename Ordenar>
double mejor_de_cinco(std::vector<T> const& datos, Ordenar ordenar) {
    double mejor = 1e9;
    for (int vez = 0; vez < 5; ++vez) {
        std::vector copia = datos;
        auto antes = std::chrono::steady_clock::now();
        ordenar(copia);
        std::chrono::duration<double, std::milli> tarda = std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, tarda.count());
    }
    return mejor;
}

template <typename T, typename Crear>
void medir(char const* nombre, Crear crear) {
    std::mt19937 azar(1);
    std::vector<T> datos(1'000'000);
    for (T& dato : datos) dato = crear(static_cast<int>(azar()));
    double con_qsort = mejor_de_cinco(datos, [](std::vector<T>& v) {
        std::qsort(v.data(), v.size(), sizeof v[0], comparar<T>);
    });
    double con_sort = mejor_de_cinco(datos, [](std::vector<T>& v) {
        std::sort(v.begin(), v.end(), [](T const& a, T const& b) { return clave(a) < clave(b); });
    });
    std::println("{:<18} qsort {:4.0f} ms   sort {:4.0f} ms   {:.1f}", nombre, con_qsort, con_sort,
                 con_qsort / con_sort);
}

int main() {
    medir<int>("int", [](int x) { return x; });
    medir<double>("double", [](int x) { return x / 3.0; });
    medir<Ficha>("Ficha, 64 bytes", [](int x) { return Ficha{x, {}}; });
}
