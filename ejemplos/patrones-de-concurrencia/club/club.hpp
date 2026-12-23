// Un club de ajedrez por internet. Cada jugador manda sus jugadas, una por
// línea, y el club le contesta el número de la jugada.
#pragma once
#include <arpa/inet.h>
#include <netinet/tcp.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <unistd.h>

#include <atomic>
#include <cerrno>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <string>
#include <string_view>

inline constexpr std::uint16_t PUERTA = 7464;
inline constexpr std::size_t TROZO = 256;

inline std::atomic<long> peticiones_de_memoria = 0;
inline std::atomic<long> pedido = 0, lo_mas_pedido = 0;  // en bytes

inline sockaddr_in direccion(std::uint16_t puerta = PUERTA) {
    sockaddr_in d{};
    d.sin_family = AF_INET;
    d.sin_port = htons(puerta);
    d.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    return d;
}

inline void comprueba(bool bien, const char* que) {
    if (bien) return;
    std::perror(que);
    std::exit(1);
}

inline void caben_muchos() {  // subir el límite de descriptores
    rlimit r{};
    getrlimit(RLIMIT_NOFILE, &r);
    r.rlim_cur = r.rlim_max;
    setrlimit(RLIMIT_NOFILE, &r);
}

inline int abre_la_puerta(std::uint16_t puerta = PUERTA) {
    caben_muchos();
    const int fd = socket(AF_INET, SOCK_STREAM, 0);
    const int uno = 1;
    setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &uno, sizeof uno);
    const sockaddr_in d = direccion(puerta);
    comprueba(bind(fd, reinterpret_cast<const sockaddr*>(&d), sizeof d) == 0,
              "bind");
    comprueba(listen(fd, 4096) == 0, "listen");
    return fd;
}

// region: partida
struct Partida {
    std::string a_medias;  // lo que ha llegado de una línea sin terminar
    int jugadas = 0;

    // Recibe un trozo de lo que ha dicho el jugador y añade las respuestas.
    void atiende(std::string_view trozo, std::string& respuesta);
};
// endregion

// Lo que tarda el club en mirar una partida a fondo.
inline long analiza() {
    long x = 1;
    for (int i = 0; i < 40'000'000; ++i) {
        x = x * 31 + i;
        asm volatile("" : "+r"(x));
    }
    return x;
}

// region: atiende
inline void Partida::atiende(std::string_view trozo, std::string& respuesta) {
    a_medias += trozo;
    for (std::size_t fin; (fin = a_medias.find('\n')) != std::string::npos;) {
        if (a_medias.compare(0, fin, "analiza") == 0) analiza();
        ++jugadas;
        respuesta += std::to_string(jugadas) + '\n';
        a_medias.erase(0, fin + 1);
    }
}
// endregion

// La memoria del programa en su momento de más gasto, en KB.
inline long residente() {
    std::FILE* f = std::fopen("/proc/self/status", "r");
    char linea[256];
    long kb = 0;
    while (std::fgets(linea, sizeof linea, f) != nullptr)
        if (std::sscanf(linea, "VmHWM: %ld", &kb) == 1) break;
    std::fclose(f);
    return kb;
}

// Al cerrarse el último jugador, el club dice lo que ha gastado y se va.
[[noreturn]] inline void cierra(const char* quien) {
    rusage r{};
    getrusage(RUSAGE_SELF, &r);
    std::printf("%s %ld %ld %ld %ld\n", quien, r.ru_nvcsw,
                peticiones_de_memoria.load(), lo_mas_pedido.load(),
                residente());
    std::fflush(stdout);
    std::_Exit(0);
}
