#include <cstdint>
#include <numeric>

#include "trabajos.hpp"

struct Cuenta {
    int trabajos = 0;
    std::atomic<int> trozos = 0;
};

// region: uno-por-trozo
void con_un_trabajo_por_trozo(Sistema& s, int total, int trozo, auto hacer,
                              Cuenta& cuenta) {
    Contador c;
    std::vector<Trabajo> trabajos;
    for (int desde = 0; desde < total; desde += trozo)
        trabajos.push_back({[&, desde] {
            hacer(desde, std::min(desde + trozo, total));
            ++cuenta.trozos;
        }});
    cuenta.trabajos = static_cast<int>(trabajos.size());
    s.lanzar(std::move(trabajos), c);
    s.esperar(c);
}
// endregion

// region: uno-por-hilo
void con_un_trabajo_por_hilo(Sistema& s, int hilos, int total, int trozo,
                             auto hacer, Cuenta& cuenta) {
    std::atomic<int> siguiente = 0;  // lo primero que no ha cogido nadie
    auto coger = [&] {
        for (int desde; (desde = siguiente.fetch_add(trozo)) < total;) {
            hacer(desde, std::min(desde + trozo, total));
            ++cuenta.trozos;
        }
    };
    Contador c;
    cuenta.trabajos = hilos;
    std::vector<Trabajo> trabajos;
    for (int h = 0; h < hilos; ++h) trabajos.push_back({coger});
    s.lanzar(std::move(trabajos), c);
    s.esperar(c);
}
// endregion

int main() {
    constexpr int hilos = 8, total = 100'000, trozo = 64;
    Sistema s{hilos, hilos + 1};
    s.correr([&] {
        auto probar = [&](const char* nombre, auto repartir) {
            std::vector<std::int64_t> v(total);
            Cuenta cuenta;
            repartir(cuenta, [&](int desde, int hasta) {
                for (int i = desde; i < hasta; ++i)
                    v[static_cast<std::size_t>(i)] += std::int64_t{i} * i;
            });
            std::println("{:20}{:5} trabajos, {} trozos, suma {}", nombre,
                         cuenta.trabajos, cuenta.trozos.load(),
                         std::accumulate(v.begin(), v.end(), std::int64_t{0}));
        };
        probar("uno por trozo", [&](Cuenta& cuenta, auto hacer) {
            con_un_trabajo_por_trozo(s, total, trozo, hacer, cuenta);
        });
        probar("uno por hilo", [&](Cuenta& cuenta, auto hacer) {
            con_un_trabajo_por_hilo(s, hilos, total, trozo, hacer, cuenta);
        });
    });
}
