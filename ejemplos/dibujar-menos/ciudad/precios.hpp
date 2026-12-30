// Lo que cuesta cada cosa en este modelo, y dos relojes para sumarlo.
#pragma once
#include <algorithm>
#include <format>
#include <string>

inline std::string con_coma(double v, int cifras) {
    std::string s = std::format("{:.{}f}", v, cifras);
    std::ranges::replace(s, '.', ',');
    return s;
}

// region: precios
// Microsegundos inventados, para poder seguir la cuenta.
struct Precios {
    double llamada = 1;         // la CPU, por cada orden de dibujar
    double copia = 0.02;        // la CPU, por cada una de las copias
    double plano = 0.005;       // la CPU, una caja contra un plano
    double pregunta = 1.5;      // la CPU, abrir, dibujar y cerrar
    double triangulo = 0.0005;  // la GPU
    double pixel = 0.0001;      // la GPU, al rellenar una caja
    double vuelta = 10;         // de la GPU a la CPU
};
// endregion

// region: reloj
// Dos que trabajan a la vez. La CPU escribe órdenes y la GPU las hace.
class Reloj {
public:
    // Devuelve cuándo acaba la GPU lo que se le acaba de mandar.
    double manda(double de_cpu, double de_gpu) {
        cpu += de_cpu;
        gpu_parada += std::max(0.0, cpu - gpu);
        gpu = std::max(cpu, gpu) + de_gpu;
        return gpu;
    }
    void espera_hasta(double cuando) {
        cpu_parada += std::max(0.0, cuando - cpu);
        cpu = std::max(cpu, cuando);
    }
    double ahora() const { return cpu; }
    double total() const { return std::max(cpu, gpu); }
    double cpu_parada = 0, gpu_parada = 0;

private:
    double cpu = 0, gpu = 0;
};
// endregion
