#include <print>

struct Entrada {};

template <class Estado>
struct PinCorriente {
    unsigned* registro;
    Estado estado;
};

// region: vacio
template <class Estado>
struct Pin {
    unsigned* registro;
    [[no_unique_address]] Estado estado;
};
// endregion

int main() {
    std::println("Entrada {}, con un miembro corriente {}, con el atributo {}",
                 sizeof(Entrada), sizeof(PinCorriente<Entrada>), sizeof(Pin<Entrada>));
}
