#include <coroutine>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <format>
#include <fstream>
#include <map>
#include <print>
#include <string>

struct serie {
    struct promise_type;
    std::coroutine_handle<promise_type> marco;
};

static std::size_t pedido;

struct serie::promise_type {
    std::int64_t actual = 0;
    serie get_return_object() { return {std::coroutine_handle<promise_type>::from_promise(*this)}; }
    std::suspend_always initial_suspend() { return {}; }
    std::suspend_always final_suspend() noexcept { return {}; }
    std::suspend_always yield_value(std::int64_t n) {
        actual = n;
        return {};
    }
    void return_void() {}
    void unhandled_exception() { throw; }

    void *operator new(std::size_t cuanto) {
        pedido = cuanto;
        return std::calloc(1, cuanto);
    }
    void operator delete(void *marco) { std::free(marco); }
};

// region: serie
serie de_siete_en_siete(std::int64_t desde, std::int64_t hasta) {
    for (std::int64_t n = desde; n <= hasta; n += 7) co_yield n;
}
// endregion

// Lo que escribe `nm -C`: dirección, tipo y nombre.
static std::map<std::uint64_t, std::string> lee_simbolos(const char *archivo) {
    std::map<std::uint64_t, std::string> nombres;
    std::ifstream entrada(archivo);
    for (std::string linea; std::getline(entrada, linea);)
        if (linea.size() > 19 && linea[0] == '0') nombres[std::stoull(linea.substr(0, 16), nullptr, 16)] = linea.substr(19);
    return nombres;
}

static std::string sin_parametros(const std::string &nombre) {
    return nombre.substr(0, nombre.find('(')) + nombre.substr(nombre.rfind(')') + 1);
}

static std::string byte_a_byte(const char *bytes) {
    std::string texto = "bytes";
    for (int cual = 0; cual < 8; cual++) texto += std::format(" {:02x}", static_cast<unsigned char>(bytes[cual]));
    return texto;
}

static void vuelca(const serie &s, const std::map<std::uint64_t, std::string> &nombres) {
    const auto *bytes = static_cast<const char *>(s.marco.address());
    const auto *promesa = reinterpret_cast<const char *>(&s.marco.promise());
    for (std::size_t lugar = 0; lugar < pedido; lugar += 8) {
        std::uint64_t palabra;
        std::memcpy(&palabra, bytes + lugar, 8);
        const auto nombre = nombres.find(palabra);
        std::string que = nombre != nombres.end() ? sin_parametros(nombre->second)
                          : palabra < 0x10000     ? std::format("{:#x}", palabra)
                                                  : byte_a_byte(bytes + lugar);
        std::println("  +{:<3}{}{}", lugar, que, bytes + lugar == promesa ? "   <- la promesa" : "");
    }
}

int main(int, char **argumentos) {
    const auto nombres = lee_simbolos(argumentos[1]);
    const serie s = de_siete_en_siete(0x100, 0x10c);
    std::println("el marco ocupa {} bytes", pedido);
    std::println("parada antes de empezar");
    vuelca(s, nombres);
    s.marco.resume();
    std::println("parada en el primer co_yield");
    vuelca(s, nombres);
    while (!s.marco.done()) s.marco.resume();
    std::println("acabada");
    vuelca(s, nombres);
    s.marco.destroy();
}
