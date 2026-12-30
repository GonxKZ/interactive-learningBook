#include <chrono>
#include <print>
#include <thread>
using namespace std::chrono_literals;

// region: trabajo
void reproduce(std::stop_token parada, int& trozos) {
    while (!parada.stop_requested()) {
        std::this_thread::sleep_for(10ms);  // sonaría un trozo
        trozos++;
    }
}
// endregion

int main() {
    int trozos = 0;
    // region: main
    std::jthread musica{reproduce, std::ref(trozos)};
    std::this_thread::sleep_for(200ms);
    bool primera = musica.request_stop();
    bool segunda = musica.request_stop();
    musica.join();
    // endregion
    std::println("sonaron trozos: {}", trozos > 0 ? "sí" : "no");
    std::println("primera petición: {}, segunda: {}", primera, segunda);
}
