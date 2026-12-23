#include <print>

// region: pasado
class Registro {
public:
    explicit Registro(int primero) : siguiente{primero} {}
    int apunta() { return siguiente++; }

private:
    int siguiente;
};

struct Mapa {
    explicit Mapa(Registro& registro) : numero{registro.apunta()} {}
    int numero;
};

int main() {
    Registro de_ana{100}, de_luis{100};
    const Mapa bosque{de_ana}, cueva{de_ana}, playa{de_luis};
    // endregion
    std::println("en la partida de Ana, {} y {}", bosque.numero, cueva.numero);
    std::println("en la de Luis, {}", playa.numero);
}
