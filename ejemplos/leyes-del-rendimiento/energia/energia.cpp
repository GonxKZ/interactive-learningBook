#include "bucle.hpp"
#include "medir.hpp"
#include <chrono>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <string>
#include <thread>
#include <vector>

// region: vatios
// El sensor del procesador da la potencia media en microvatios.
std::filesystem::path sensor() {
    std::filesystem::directory_iterator sensores("/sys/class/hwmon");
    for (auto& uno : sensores)
        if (exists(uno.path() / "power1_average"))
            return uno.path() / "power1_average";
    return {};
}

double vatios(const std::filesystem::path& donde) {
    double microvatios = 0;
    std::ifstream(donde) >> microvatios;
    return microvatios / 1e6;
}
// endregion

// region: gasto
struct Gasto {
    double julios = 0, cuentas = 0, segundos = 0;
};

// Ocho hilos hacen cuentas durante un segundo. Cada 50 milésimas se lee
// el sensor, y se suma lo que ha gastado el procesador entero.
template <class V>
void un_segundo(Gasto& gasto, const std::filesystem::path& donde) {
    using namespace std::chrono;
    std::vector<std::jthread> hilos;
    std::vector<double> hechas(8);
    for (double& suyas : hechas)
        hilos.emplace_back([&suyas](std::stop_token parar) {
            const std::vector<float> datos(6144, 1.0f);
            double cuantas = 0;
            while (!parar.stop_requested()) {
                usar(bucle<V, 16>(datos.data(), datos.size()));
                cuantas += 32.0 * datos.size();
            }
            suyas = cuantas;
        });
    auto antes = steady_clock::now();
    for (int vez = 0; vez < 20; vez++) {
        std::this_thread::sleep_for(50ms);
        auto ahora = steady_clock::now();
        double paso = duration<double>(ahora - antes).count();
        gasto.julios += vatios(donde) * paso;
        gasto.segundos += paso;
        antes = ahora;
    }
    for (auto& hilo : hilos) hilo.request_stop();
    hilos.clear();
    for (double suyas : hechas) gasto.cuentas += suyas;
}
// endregion

int main() {
    auto donde = sensor();
    if (donde.empty()) return 1;
    Gasto uno, ocho;
    for (int ronda = 0; ronda < 15; ronda++) {
        un_segundo<float>(uno, donde);
        un_segundo<Vector<8>>(ocho, donde);
    }
    auto fila = [&](const char* nombre, const Gasto& g) {
        std::printf("%-13s %6.1f W %9.2f\n", nombre, g.julios / g.segundos,
                    (g.julios / g.cuentas) / (ocho.julios / ocho.cuentas));
    };
    std::puts("              potencia  julios por cuenta");
    fila("de uno en uno", uno);
    fila("de 8 en 8", ocho);
}
