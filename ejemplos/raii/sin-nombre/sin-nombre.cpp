#include <mutex>
#include <print>
#include <thread>

std::mutex cerrojo;

// Lo que ve otro hilo mientras tanto.
void intentar(const char* linea) {
    const bool libre = cerrojo.try_lock();
    if (libre) cerrojo.unlock();
    std::println("{}  {}", libre ? "libre " : "echado", linea);
}

void mirar(const char* linea) {
    std::thread otro{intentar, linea};
    otro.join();
}

int main() {
    // region: tres
    {
        std::lock_guard<std::mutex>{cerrojo};
        mirar("std::lock_guard<std::mutex>{cerrojo};");
    }
    {
        std::unique_lock<std::mutex>(cerrojo);
        mirar("std::unique_lock<std::mutex>(cerrojo);");
    }
    {
        std::lock_guard<std::mutex> guardian{cerrojo};
        mirar("std::lock_guard<std::mutex> guardian{cerrojo};");
    }
    // endregion
}
