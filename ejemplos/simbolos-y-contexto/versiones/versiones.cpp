#include <print>

namespace dibujo {
    namespace v1 {
        void linea() { std::println("a un color"); }
    }
    inline namespace v2 {
        void linea() { std::println("con degradado"); }
    }
}

int main() {
    dibujo::linea();
    dibujo::v1::linea();
}
