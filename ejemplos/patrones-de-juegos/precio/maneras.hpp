#pragma once
#include <array>
#include <cstdint>

struct Peticion { int sonido, volumen; };

class Audio {
public:
    virtual ~Audio() = default;
    virtual void suena(Peticion p) = 0;
};
class Suma final : public Audio {  // en lugar de sonar, apunta el volumen
public:
    long total = 0;
    void suena(Peticion p) override { total += p.volumen; }
};

struct Guia {
    static Audio* audio;
};

struct Anillo {
    static constexpr std::uint32_t SITIOS = 256;
    std::array<Peticion, SITIOS> sitio;
    std::uint32_t puestas = 0, sacadas = 0;
};

long directa(int veces);
long por_parametro(Audio& audio, int veces);
long por_la_guia(int veces);
void a_la_cola(Anillo& cola, int veces);
long atiende(Anillo& cola);
