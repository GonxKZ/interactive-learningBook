#include <cstdio>

// region: dueno
/** Dueño de un int, como `std::unique_ptr`. Mover uno es copiar un puntero y dejar a cero el de antes. */
struct Dueno trivially_relocatable_if_eligible {
    int* p = nullptr;
    explicit Dueno(int n) : p(new int(n)) {}
    Dueno(Dueno&& otro) noexcept : p(otro.p) { otro.p = nullptr; }
    ~Dueno() { delete p; }
};
// endregion

struct SinDecirlo {
    int* p = nullptr;
    SinDecirlo(SinDecirlo&& otro) noexcept : p(otro.p) { otro.p = nullptr; }
    ~SinDecirlo() { delete p; }
};

int main() {
    std::printf("Dueno       %s\n", __builtin_is_cpp_trivially_relocatable(Dueno) ? "se puede llevar copiando sus bytes" : "no");
    std::printf("SinDecirlo  %s\n", __builtin_is_cpp_trivially_relocatable(SinDecirlo) ? "sí" : "hay que moverlo y destruir el de antes");
}
