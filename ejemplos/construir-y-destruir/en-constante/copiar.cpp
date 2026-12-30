#include <cstdlib>
#include <memory>
#include <print>

class Copia {
public:
    explicit Copia(int numero) : numero_{numero} {}
    Copia(const Copia& otra) : numero_{otra.numero_} {
        if (numero_ == 3) throw numero_;
        std::println("copiada la {}", numero_);
    }
    ~Copia() { std::println("destruida la {}", numero_); }

private:
    int numero_;
};

int main() {
    const Copia originales[]{Copia{1}, Copia{2}, Copia{3}, Copia{4}};
    std::allocator<Copia> asignador;
    Copia* sitio = asignador.allocate(4);
    try {
        std::uninitialized_copy_n(originales, 4, sitio);
        std::println("copiadas las cuatro");
    } catch (int numero) {
        std::println("la {} no se deja copiar", numero);
    }
    asignador.deallocate(sitio, 4);
    std::println("fin");
}
