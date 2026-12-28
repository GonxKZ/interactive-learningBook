#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <queue>
#include <random>
#include <string>
#include <vector>

using Numero = std::uint32_t;
constexpr std::size_t MIB = 1 << 20;
constexpr std::size_t EN_EL_DISCO = 256 * MIB, MEMORIA = 8 * MIB, BLOQUE = MIB / 8;

std::size_t leidos = 0, escritos = 0;

/** Un tramo de un archivo, que se lee bloque a bloque. */
class Tramo {
public:
    Tramo(std::FILE* archivo, std::size_t desde, std::size_t hasta) : archivo_(archivo), va_(desde), hasta_(hasta) {
        rellenar();
    }
    bool queda() const { return i_ < bloque_.size(); }
    Numero primero() const { return bloque_[i_]; }
    void pasar() {
        if (++i_ == bloque_.size()) rellenar();
    }

private:
    void rellenar() {
        bloque_.resize(std::min(BLOQUE, hasta_ - va_) / sizeof(Numero));
        std::fseek(archivo_, static_cast<long>(va_), SEEK_SET);
        if (std::fread(bloque_.data(), sizeof(Numero), bloque_.size(), archivo_) != bloque_.size()) std::abort();
        va_ += bloque_.size() * sizeof(Numero);
        leidos += bloque_.size() * sizeof(Numero);
        i_ = 0;
    }
    std::FILE* archivo_;
    std::size_t va_, hasta_, i_ = 0;
    std::vector<Numero> bloque_;
};

/** Junta números hasta tener un bloque y entonces lo escribe. */
class Salida {
public:
    explicit Salida(std::FILE* archivo) : archivo_(archivo) { bloque_.reserve(BLOQUE / sizeof(Numero)); }
    ~Salida() { vaciar(); }
    void poner(Numero x) {
        bloque_.push_back(x);
        if (bloque_.size() == BLOQUE / sizeof(Numero)) vaciar();
    }

private:
    void vaciar() {
        escritos += std::fwrite(bloque_.data(), sizeof(Numero), bloque_.size(), archivo_) * sizeof(Numero);
        bloque_.clear();
    }
    std::FILE* archivo_;
    std::vector<Numero> bloque_;
};

// region: mezclar
/** Junta varios tramos en orden en uno solo. En memoria hay un bloque de cada uno y una cola con el primero de cada cual. */
void mezclar(std::vector<Tramo>& tramos, Salida& salida) {
    const auto despues = [&](std::size_t a, std::size_t b) { return tramos[b].primero() < tramos[a].primero(); };
    std::priority_queue<std::size_t, std::vector<std::size_t>, decltype(despues)> cola(despues);
    for (std::size_t t = 0; t < tramos.size(); ++t) cola.push(t);
    while (!cola.empty()) {
        const std::size_t t = cola.top();
        cola.pop();
        salida.poner(tramos[t].primero());
        tramos[t].pasar();
        if (tramos[t].queda()) cola.push(t);
    }
}
// endregion

// region: formar
/** Llena la memoria, la ordena y la escribe, hasta acabar el archivo. */
void formar_tramos(std::FILE* de, std::FILE* a) {
    std::vector<Numero> memoria(MEMORIA / sizeof(Numero));
    for (std::size_t va = 0; va < EN_EL_DISCO; va += MEMORIA) {
        leidos += std::fread(memoria.data(), 1, MEMORIA, de);
        std::sort(memoria.begin(), memoria.end());
        escritos += std::fwrite(memoria.data(), 1, MEMORIA, a);
    }
}
// endregion

/** Ordena el archivo mezclando `vias` tramos cada vez y dice cuántas mezclas ha hecho falta encadenar. */
int ordenar(std::FILE*& datos, std::FILE*& otro, std::size_t vias) {
    formar_tramos(datos, otro);
    std::swap(datos, otro);
    int mezclas = 0;
    for (std::size_t largo = MEMORIA; largo < EN_EL_DISCO; largo *= vias) {
        std::rewind(otro);
        for (std::size_t va = 0; va < EN_EL_DISCO; va += vias * largo) {
            std::vector<Tramo> tramos;
            for (std::size_t t = va; t < std::min(va + vias * largo, EN_EL_DISCO); t += largo)
                tramos.emplace_back(datos, t, std::min(t + largo, EN_EL_DISCO));
            Salida salida(otro);
            mezclar(tramos, salida);
        }
        std::swap(datos, otro);
        ++mezclas;
    }
    return mezclas;
}

int main() {
    std::printf("%zu MiB en el disco, %zu MiB de memoria, bloques de %zu KiB, %zu tramos\n", EN_EL_DISCO / MIB,
                MEMORIA / MIB, BLOQUE / 1024, EN_EL_DISCO / MEMORIA);
    std::puts("tramos por mezcla   mezclas   MiB leídos   MiB escritos");
    for (std::size_t vias : {2, 6, 32}) {
        std::FILE *datos = std::tmpfile(), *otro = std::tmpfile();
        if (datos == nullptr || otro == nullptr) return std::puts("no se puede crear el archivo"), 1;
        std::mt19937 azar(33);
        std::vector<Numero> trozo(MIB / sizeof(Numero));
        std::uint64_t suma = 0;
        for (std::size_t va = 0; va < EN_EL_DISCO; va += MIB) {
            for (Numero& x : trozo) suma += x = static_cast<Numero>(azar());
            std::fwrite(trozo.data(), 1, MIB, datos);
        }
        std::rewind(datos);
        leidos = escritos = 0;
        const int mezclas = ordenar(datos, otro, vias);
        std::printf("%17zu %9d %12zu %14zu\n", vias, mezclas, leidos / MIB, escritos / MIB);

        std::rewind(datos);
        for (Numero anterior = 0; std::fread(trozo.data(), 1, MIB, datos) == MIB; anterior = trozo.back()) {
            if (trozo.front() < anterior || !std::is_sorted(trozo.begin(), trozo.end())) std::abort();
            for (Numero x : trozo) suma -= x;
        }
        if (suma != 0) std::abort();
        std::fclose(datos);
        std::fclose(otro);
    }
}
