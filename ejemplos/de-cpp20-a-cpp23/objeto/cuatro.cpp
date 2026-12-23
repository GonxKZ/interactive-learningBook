#include <print>
#include <string>
#include <utility>

// region: cuatro
class Caja {
public:
    explicit Caja(std::string dentro) : dentro_(std::move(dentro)) {}

    std::string &valor() & { return dentro_; }
    const std::string &valor() const & { return dentro_; }
    std::string &&valor() && { return std::move(dentro_); }
    const std::string &&valor() const && { return std::move(dentro_); }

private:
    std::string dentro_;
};
// endregion

#include "usar.hpp"
