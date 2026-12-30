#include <bit>
#include <cassert>
#include <cstddef>
#include <deque>
#include <print>
#include <random>
#include <vector>

// region: cola
class Circular {
    std::vector<long> sitio;
    std::size_t primero = 0;  // dónde está el primero
    std::size_t final = 0;    // dónde irá el próximo por detrás

    long& casilla(std::size_t i) { return sitio[i & (sitio.size() - 1)]; }

public:
    explicit Circular(std::size_t capacidad) : sitio(capacidad) {
        assert(std::has_single_bit(capacidad));
    }
    std::size_t cuantos() const { return final - primero; }
    bool llena() const { return cuantos() == sitio.size(); }

    void meter_detras(long x) { casilla(final++) = x; }
    long sacar_delante() { return casilla(primero++); }
    void meter_delante(long x) { casilla(--primero) = x; }
    long sacar_detras() { return casilla(--final); }
};
// endregion

int main() {
    // region: comparar
    Circular cola{8};
    std::deque<long> modelo;
    std::mt19937_64 azar(1);
    long llenas = 0;
    for (long i = 0; i < 1'000'000; ++i) {
        const auto operacion = azar() % 4;
        if (operacion == 0 && !cola.llena()) {
            cola.meter_detras(i);
            modelo.push_back(i);
        } else if (operacion == 1 && !cola.llena()) {
            cola.meter_delante(i);
            modelo.push_front(i);
        } else if (operacion == 2 && cola.cuantos() > 0) {
            const long sacado = cola.sacar_delante();
            assert(sacado == modelo.front());
            modelo.pop_front();
        } else if (operacion == 3 && cola.cuantos() > 0) {
            const long sacado = cola.sacar_detras();
            assert(sacado == modelo.back());
            modelo.pop_back();
        }
        assert(cola.cuantos() == modelo.size());
        llenas += cola.llena();
    }
    // endregion
    std::println("un millón de operaciones, y las dos colas dicen lo mismo");
    std::println("la circular ha estado llena tras {} de ellas", llenas);
}
