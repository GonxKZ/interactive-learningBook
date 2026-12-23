#include <mutex>
#include <optional>
#include <thread>
#include <vector>

class Notas {
    std::vector<int> notas_{4, 6, 8};
    mutable std::mutex cerrojo_;
    mutable std::optional<int> suma_;

public:
    int suma() const {
        std::scoped_lock guarda{cerrojo_};
        if (!suma_) {
            int total = 0;
            for (int nota : notas_) total += nota;
            suma_ = total;
        }
        return *suma_;
    }
};

int main() {
    const Notas notas;
    int una = 0, otra = 0;
    {
        std::jthread hilo([&] { una = notas.suma(); });
        otra = notas.suma();
    }
    return una - otra;
}
