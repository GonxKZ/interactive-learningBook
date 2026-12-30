#include <chrono>
#include <future>
#include <print>
#include <stdexcept>
#include <thread>
using namespace std::chrono_literals;

// region: quien
const char* quien(std::thread::id el_que_pide) {
    if (std::this_thread::get_id() == el_que_pide) return "el mismo hilo";
    return "otro hilo";
}
// endregion

int main() {
    // region: lanzar
    auto yo = std::this_thread::get_id();
    auto ya = std::async(std::launch::async, quien, yo);
    auto luego = std::async(std::launch::deferred, quien, yo);
    auto falla = std::async(std::launch::async, []() -> int {
        throw std::runtime_error{"no hay disco"};
    });
    // endregion

    std::println("con async la hizo {}", ya.get());
    // region: recoger
    bool empezada = luego.wait_for(0s) != std::future_status::deferred;
    std::println("la aplazada {} empezado", empezada ? "ya ha" : "no ha");
    std::println("con deferred la hizo {}", luego.get());
    try {
        falla.get();
    } catch (const std::exception& e) {
        std::println("el futuro traía una excepción: {}", e.what());
    }
    // endregion
}
