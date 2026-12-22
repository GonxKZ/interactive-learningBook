#include <iostream>
#include <string>
#include <utility>

class Pista {
public:
    Pista(std::string nombre, int muestras)
        : nombre_(std::move(nombre)), muestras_(new int[muestras]{}), cuantas_(muestras) {}

    Pista(Pista&& otra) noexcept
        : nombre_(std::move(otra.nombre_)), muestras_(otra.muestras_), cuantas_(otra.cuantas_) {
        otra.muestras_ = nullptr;
        otra.cuantas_ = 0;
    }

    ~Pista() { delete[] muestras_; }

    int cuantas() const { return cuantas_; }

private:
    std::string nombre_;
    int* muestras_;
    int cuantas_;
};

int main() {
    Pista bajo("bajo", 4);
    {
        Pista copia_maestra = std::move(bajo);
        std::cout << "la maestra tiene " << copia_maestra.cuantas() << " muestras\n";
    }
    std::cout << "a bajo le quedan " << bajo.cuantas() << '\n';
}
