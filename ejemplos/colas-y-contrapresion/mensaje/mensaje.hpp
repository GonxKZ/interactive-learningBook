#pragma once
#include <array>
#include <cstring>
#include <memory>
#include <span>
#include <variant>

struct Cuenta {
    long peticiones = 0, copiados = 0;
};
inline Cuenta cuenta;

inline void copia(char* a, std::span<const char> de)
{
    std::memcpy(a, de.data(), de.size());
    cuenta.copiados += static_cast<long>(de.size());
}

// region: mensaje
struct Corto {
    unsigned char cuantos;
    std::array<char, 31> letras;
};
struct Largo {
    std::shared_ptr<char[]> letras;  // lleva la cuenta de cuántos lo tienen
    std::size_t cuantos;
};

class Mensaje {
    std::variant<Corto, Largo> dentro;

public:
    explicit Mensaje(std::span<const char> datos)
    {
        if (datos.size() <= 31) {
            Corto corto{static_cast<unsigned char>(datos.size()), {}};
            copia(corto.letras.data(), datos);
            dentro = corto;
        } else {
            Largo largo{std::make_shared_for_overwrite<char[]>(datos.size()), datos.size()};
            ++cuenta.peticiones;
            copia(largo.letras.get(), datos);
            dentro = std::move(largo);
        }
    }
    Mensaje(const Mensaje& otro) : dentro{otro.dentro}
    {
        if (const Corto* corto = std::get_if<Corto>(&dentro)) cuenta.copiados += corto->cuantos;
    }
    Mensaje& operator=(const Mensaje&) = delete;

    long cuantos_lo_tienen() const
    {
        const Largo* largo = std::get_if<Largo>(&dentro);
        return largo ? largo->letras.use_count() : 1;
    }
};
// endregion

/// La otra manera: una copia entera para cada uno.
struct SiempreCopia {
    std::unique_ptr<char[]> letras;
    std::size_t cuantos;

    explicit SiempreCopia(std::span<const char> datos)
        : letras{std::make_unique_for_overwrite<char[]>(datos.size())}, cuantos{datos.size()}
    {
        ++cuenta.peticiones;
        copia(letras.get(), datos);
    }
    SiempreCopia(const SiempreCopia& otro) : SiempreCopia{std::span{otro.letras.get(), otro.cuantos}} {}
};
