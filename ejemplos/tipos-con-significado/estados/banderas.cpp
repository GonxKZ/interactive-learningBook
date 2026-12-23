#include <print>
#include <string>

struct Nivel {
    bool cargando = false;
    bool listo = false;
    bool fallido = false;
    int porcentaje = 0;
    std::string motivo;
};

void pintar(const Nivel& n) {
    if (n.cargando)
        std::println("cargando, {} %", n.porcentaje);
    else if (n.fallido)
        std::println("no se pudo cargar: {}", n.motivo);
    else if (n.listo)
        std::println("listo");
    else
        std::println("pulsa para cargar");
}

int main() {
    Nivel nivel;
    pintar(nivel);
    nivel.cargando = true;
    nivel.porcentaje = 40;
    pintar(nivel);
    nivel.fallido = true;
    nivel.motivo = "no hay archivo";
    pintar(nivel);
}
