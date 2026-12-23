#include <cstdio>
#include <cstring>
#include <utility>
#include <vector>

// region: clase
class Nombre {
public:
    static inline int reservas = 0;

    explicit Nombre(const char* texto) : letras_(duplicar(texto)) {}
    ~Nombre() { delete[] letras_; }

    Nombre(const Nombre& otro) : letras_(duplicar(otro.letras_)) {}
    Nombre& operator=(const Nombre& otro) {
        Nombre copia(otro);
        std::swap(letras_, copia.letras_);
        return *this;
    }
    // endregion
#ifdef MOVER
    // region: mover
    Nombre(Nombre&& otro) noexcept : letras_(std::exchange(otro.letras_, nullptr)) {}
    Nombre& operator=(Nombre&& otro) noexcept {
        Nombre suyo(std::move(otro));
        std::swap(letras_, suyo.letras_);
        return *this;
    }
    // endregion
#endif

private:
    char* letras_;

    static char* duplicar(const char* texto) {
        if (texto == nullptr) return nullptr;
        ++reservas;
        char* nuevas = new char[std::strlen(texto) + 1];
        return std::strcpy(nuevas, texto);
    }
};

int main() {
    // region: usar
    std::vector<Nombre> lista;
    for (int i = 0; i < 100; ++i) lista.emplace_back("Ada");
    std::printf("cien nombres, %d reservas\n", Nombre::reservas);
    // endregion
}
