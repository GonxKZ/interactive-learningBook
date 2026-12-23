// Llama una vez a cada bucle con 100 000 elementos.
#include <cstddef>
#include <print>
#include <span>
#include <string_view>
#include <vector>

using Columna = std::span<float>;
using Lee = std::span<const float>;
void mueve(Columna x, Lee vx, float dt);
void llama(Columna vx);
void apaga_a_veces(Columna brillo, Lee edad, float dura);
void apaga_siempre(Columna brillo, Lee edad, float dura);
std::size_t busca(Lee edad, float dura);
float suma(Lee energia);
float suma_en_ocho(Lee energia);
void arrastra(Columna x, Lee paso);

float frena(float v) { return v * 0.75F; }

int main(int argc, char** argv) {
    if (argc < 2) return 2;
    const std::string_view cual = argv[1];
    std::vector<float> a(100'000), b(100'000, 0.1F);
    for (std::size_t i = 0; i < a.size(); ++i) a[i] = float(i % 13);
    // Dos de cada cinco han durado bastante, sin ningún orden.
    std::vector<float> edad(a.size());
    unsigned azar = 1;
    for (float& e : edad) {
        azar = azar * 1'103'515'245 + 12'345;
        e = float(azar >> 16 & 1023) / 1024;
    }
    if (cual == "mueve") mueve(a, b, 0.5F);
    if (cual == "llama") llama(a);
    if (cual == "apaga_a_veces") apaga_a_veces(a, edad, 0.6F);
    if (cual == "apaga_siempre") apaga_siempre(a, edad, 0.6F);
    if (cual == "busca") return busca(edad, 2) != a.size();
    if (cual == "suma") return suma(b) < 1;
    if (cual == "suma_en_ocho") return suma_en_ocho(b) < 1;
    if (cual == "arrastra") arrastra(a, b);
    if (cual == "sumas") {
        std::println("de una en una      {}", suma(b));
        std::println("en ocho montones   {}", suma_en_ocho(b));
    }
}
