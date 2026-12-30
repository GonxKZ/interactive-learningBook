#include <print>
#include <string>

namespace correo {
struct Carta {
    int paginas;
    operator int() const { return paginas; }
};
void enviar(Carta const&) { std::println("una carta"); }
void enviar(Carta const&, int copias) { std::println("{} cartas", copias); }
}

void enviar(int n) { std::println("el número {}", n); }
void enviar(std::string const& texto) { std::println("el texto {}", texto); }

int main() {
    correo::Carta carta{3};
    enviar(carta);
#ifdef TRES
    enviar(carta, 2, 5);
#endif
}
