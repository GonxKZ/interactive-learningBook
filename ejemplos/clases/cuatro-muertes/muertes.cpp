#include <print>

class Aviso {
public:
    Aviso(const char* nombre) : nombre_{nombre} {
        std::println("nace  {}", nombre_);
    }
    ~Aviso() { std::println("muere {}", nombre_); }

private:
    const char* nombre_;
};

Aviso global{"global"};

void visitar() {
    static Aviso fijo{"fijo"};
    Aviso local{"local"};
}

int main() {
    Aviso primero{"primero"};
    Aviso segundo{"segundo"};
    Aviso* pedido = new Aviso{"pedido"};
    visitar();
    visitar();
    delete pedido;
    std::println("última línea de main");
}
