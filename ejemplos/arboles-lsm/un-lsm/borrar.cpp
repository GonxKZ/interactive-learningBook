#include "lsm.hpp"
#include <print>

void cuenta(const char* cuando, const Lsm& lsm) {
    std::uintmax_t bytes = 0;
    std::size_t entradas = 0;
    for (const auto& nivel : lsm.niveles)
        for (const Tabla& t : nivel) {
            bytes += std::filesystem::file_size(t.archivo);
            entradas += t.entradas;
        }
    std::println("{:22} {:7} entradas, {:5} KiB", cuando, entradas,
                 bytes / 1024);
}

int main() {
    Lsm lsm(Politica::tamanos, 1024);
    for (Clave c = 0; c < 65'536; ++c) lsm.pon(c * 7919 % 65'536, 1);
    cuenta("al principio", lsm);
    for (Clave c = 0; c < 32'768; ++c) lsm.borra(c);
    cuenta("borrada la mitad", lsm);
    lsm.funde_todo();
    cuenta("después de fundir todo", lsm);
}
