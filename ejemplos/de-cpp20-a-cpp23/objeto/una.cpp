#include <print>
#include <string>
#include <utility>

// region: una
class Caja {
public:
    explicit Caja(std::string dentro) : dentro_(std::move(dentro)) {}

    template <class Yo>
    auto &&valor(this Yo &&yo) {
        return std::forward<Yo>(yo).dentro_;
    }

private:
    std::string dentro_;
};
// endregion

#include "usar.hpp"
