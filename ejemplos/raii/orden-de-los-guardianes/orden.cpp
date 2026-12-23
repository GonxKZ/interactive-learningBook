#include <print>

struct Aviso {
    const char* al_salir;
    ~Aviso() { std::println("{}", al_salir); }
};

int main() {
    Aviso cerrojo{"abre el cerrojo"};
    Aviso archivo{"cierra el archivo"};
    Aviso bufer{"libera el búfer"};
}
