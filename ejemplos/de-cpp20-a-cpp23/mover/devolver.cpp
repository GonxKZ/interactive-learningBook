#include <memory>
#include <utility>

// region: devolver
std::unique_ptr<int> &&pasa(std::unique_ptr<int> &&uno) {
    return uno;  // sin std::move
}
// endregion
