// Cuánta memoria pide Protobuf para mandar y recibir un millón de partículas.
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <string>
#include <vector>
#include "nube.pb.h"

// region: contador
static std::size_t peticiones, pedidos;

[[gnu::noinline]] void* operator new(std::size_t cuantos) {
    ++peticiones;
    pedidos += cuantos;
    if (void* p = std::malloc(cuantos)) return p;
    throw std::bad_alloc{};
}
[[gnu::noinline]] void operator delete(void* p) noexcept { std::free(p); }
[[gnu::noinline]] void operator delete(void* p, std::size_t) noexcept { std::free(p); }
// endregion

template <class Hacer>
void mide(const char* que, Hacer hacer) {
    const auto antes = peticiones, bytes = pedidos;
    hacer();
    std::printf("%-34s %8zu peticiones %6.1f MB\n", que, peticiones - antes,
                static_cast<double>(pedidos - bytes) / 1e6);
}

struct Particula {
    std::uint32_t id;
    float x, y, vx, vy;
    std::uint32_t color, edad;
};

int main() {
    std::vector<Particula> nube(1'000'000);
    for (std::uint32_t i = 0; i < nube.size(); ++i) {
        const auto f = static_cast<float>(i);
        nube[i] = {i, f * 0.5f, 100 - f, 0.25f, -1.5f, 0xFF000000 | i, i % 600};
    }
    std::printf("en memoria son %.1f MB\n\n", 28e-6 * static_cast<double>(nube.size()));

    std::string bytes;
    {
        // region: manda
        cable::Nube mensaje;
        mide("pasar las partículas al mensaje", [&] {
            for (const Particula& p : nube) {
                auto* q = mensaje.add_particulas();
                q->set_id(p.id);
                q->set_x(p.x);
                q->set_y(p.y);
                q->set_vx(p.vx);
                q->set_vy(p.vy);
                q->set_color(p.color);
                q->set_edad(p.edad);
            }
        });
        mide("escribir los bytes", [&] { mensaje.SerializeToString(&bytes); });
        // endregion
    }
    std::printf("%-34s %33.1f MB\n\n", "por el cable", static_cast<double>(bytes.size()) / 1e6);
    double suma = 0;
    {
        // region: recibe
        cable::Nube mensaje;
        mide("leerlos en el otro lado", [&] { mensaje.ParseFromString(bytes); });
        mide("sumar la x de todas", [&] {
            for (const auto& p : mensaje.particulas()) suma += p.x();
        });
        // endregion
    }
    {
        // region: arena
        google::protobuf::Arena arena;
        auto* mensaje = google::protobuf::Arena::CreateMessage<cable::Nube>(&arena);
        mide("leerlos en una arena", [&] { mensaje->ParseFromString(bytes); });
        // endregion
    }
    std::printf("\ncada Particula del mensaje ocupa %zu bytes, y la nuestra %zu\n",
                sizeof(cable::Particula), sizeof(Particula));
    std::printf("suma %.1f\n", suma);
}
