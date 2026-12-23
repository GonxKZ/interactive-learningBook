#include <cerrno>
#include <cstdio>
#include <cstdlib>
#include <thread>

int main() {
    // region: hilos
    errno = 0;
    int en_el_otro = 0;
    std::thread otro([&] {
        std::strtol("99999999999999999999", nullptr, 10);
        en_el_otro = errno;
    });
    otro.join();
    std::printf("en el otro hilo, %d (%s)\n", en_el_otro, en_el_otro == ERANGE ? "ERANGE" : "?");
    std::printf("en este, %d\n", errno);
    // endregion
}
