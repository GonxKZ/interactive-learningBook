#include <print>

struct Archivo {
    ~Archivo() NOEXCEPT {
        std::println("no se ha podido cerrar");
        throw 1;
    }
};

int main() {
    try {
        Archivo a;
#ifdef CON_OTRA
        throw 2;
#endif
    } catch (int n) {
        std::println("capturada la {}", n);
    }
}
