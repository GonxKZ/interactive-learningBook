#include <print>

class Marcador {
    int puntos_ = 0;

public:
    void sumar(int n) { puntos_ += n; }
    int puntos() const { return puntos_; }
};

void anunciar(Marcador const& marcador) {
    std::println("{} puntos", marcador.puntos());
}

int main() {
    Marcador marcador;
    marcador.sumar(3);
    anunciar(marcador);
}
