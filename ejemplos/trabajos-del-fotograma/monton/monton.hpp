// Un montón que reparte bloques de 2 MiB con una etiqueta y los recoge por etiqueta.
#pragma once

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <memory>
#include <mutex>
#include <new>
#include <vector>

constexpr std::size_t BLOQUE = 2 * 1024 * 1024;

using Etiqueta = std::uint32_t;  // el cero quiere decir que está libre

// region: monton
class Monton {
public:
    explicit Monton(std::size_t bloques) : de_quien(bloques, 0) {
        memoria = static_cast<std::byte*>(
            ::operator new(bloques * BLOQUE, std::align_val_t{BLOQUE}));
    }
    ~Monton() { ::operator delete(memoria, std::align_val_t{BLOQUE}); }
    Monton(const Monton&) = delete;
    Monton& operator=(const Monton&) = delete;

    std::byte* pedir_bloque(Etiqueta e) {
        std::lock_guard guarda{cerrojo};
        ++veces_cerrojo;
        auto libre = std::ranges::find(de_quien, Etiqueta{0});
        if (libre == de_quien.end()) throw std::bad_alloc{};
        *libre = e;
        return memoria + (libre - de_quien.begin()) * BLOQUE;
    }

    // Lo único que se puede devolver es una etiqueta entera.
    void liberar(Etiqueta e) {
        std::lock_guard guarda{cerrojo};
        ++veces_cerrojo;
        std::ranges::replace(de_quien, e, Etiqueta{0});
    }

    std::size_t ocupados() const {
        return de_quien.size() - std::ranges::count(de_quien, Etiqueta{0});
    }
    long veces_cerrojo = 0;

private:
    std::byte* memoria;
    std::vector<Etiqueta> de_quien;
    std::mutex cerrojo;
};
// endregion

// region: bolsa
// Lo que tiene cada hilo para una etiqueta. No la toca nadie más.
class Bolsa {
public:
    Bolsa(Monton& de, Etiqueta e) : monton{de}, etiqueta{e} {}

    void* pedir(std::size_t bytes) {
        bytes = (bytes + 15) & ~std::size_t{15};  // de 16 en 16
        if (bytes > quedan) {
            if (bytes > BLOQUE) throw std::bad_alloc{};
            siguiente = monton.pedir_bloque(etiqueta);
            quedan = BLOQUE;
        }
        void* aqui = siguiente;
        siguiente += bytes;
        quedan -= bytes;
        return aqui;
    }

private:
    Monton& monton;
    Etiqueta etiqueta;
    std::byte* siguiente = nullptr;
    std::size_t quedan = 0;
};
// endregion
