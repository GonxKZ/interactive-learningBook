#include <print>
#include <string>
#include <utility>

struct Elemento {
#ifdef SIN_TIPO
    Elemento& id(std::string s) { return id_ = std::move(s), *this; }
#else
    auto& id(this auto& yo, std::string s) {
        yo.id_ = std::move(s);
        return yo;
    }
#endif
    std::string id_;
};
struct Boton : Elemento {
    Boton& rotulo(std::string s) {
        rotulo_ = std::move(s);
        return *this;
    }
    std::string rotulo_;
};

int main() {
    Boton b;
    b.id("guardar").rotulo("Guardar cambios");
    std::println("{}: {}", b.id_, b.rotulo_);
}
