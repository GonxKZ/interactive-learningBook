#include "altavoz.hpp"

#include <array>
#include <cmath>

// region: sonido
enum class Efecto { paso, golpe };

struct Sonido {  // lo que espera el juego
    virtual ~Sonido() = default;
    virtual void suena(Efecto efecto, float volumen) = 0;
};
// endregion

// region: traduce
constexpr std::array archivos{"paso.wav", "golpe.wav"};
int en_porcentaje(float volumen) {
    return static_cast<int>(std::lround(volumen * 100));
}
// endregion

// region: de-clase
class AltavozHeredado : public Sonido, private Altavoz {
public:
    void suena(Efecto e, float volumen) override {
        toca(archivos[static_cast<std::size_t>(e)], en_porcentaje(volumen));
    }
};
// endregion

// region: de-objeto
class AltavozEnvuelto : public Sonido {
public:
    explicit AltavozEnvuelto(Altavoz& a) : altavoz{a} {}
    void suena(Efecto e, float volumen) override {
        altavoz.toca(archivos[static_cast<std::size_t>(e)],
                     en_porcentaje(volumen));
    }

private:
    Altavoz& altavoz;
};
// endregion

void pisa(Sonido& sonido) { sonido.suena(Efecto::paso, 0.35F); }

int main() {
    AltavozHeredado heredado;
    Altavoz salon;
    AltavozEnvuelto envuelto{salon};
    std::println("de clase");
    pisa(heredado);
    std::println("de objeto");
    pisa(envuelto);
    std::println("el altavoz solo      {:2} bytes", sizeof(Altavoz));
    std::println("adaptador de clase   {:2} bytes, con el altavoz dentro",
                 sizeof heredado);
    std::println("adaptador de objeto  {:2} bytes, y el altavoz aparte",
                 sizeof envuelto);
}
