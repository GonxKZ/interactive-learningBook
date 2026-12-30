#include <type_traits>

void cualquiera();
void callada() noexcept;

static_assert(!std::is_same_v<decltype(cualquiera), decltype(callada)>);

void (*uno)() = callada;
void (*otro)() noexcept = cualquiera;
