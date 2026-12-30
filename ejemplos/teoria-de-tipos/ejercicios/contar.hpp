#pragma once
#include <cstddef>
#include <optional>
#include <utility>
#include <variant>

enum class Palo { oros, copas, espadas, bastos };

template <class T>
constexpr std::size_t valores = 0;
template <>
constexpr std::size_t valores<std::monostate> = 1;
template <>
constexpr std::size_t valores<bool> = 2;
template <>
constexpr std::size_t valores<Palo> = 4;

template <class A, class B>
constexpr std::size_t valores<std::pair<A, B>> = valores<A> * valores<B>;
template <class... Ts>
constexpr std::size_t valores<std::variant<Ts...>> = (0 + ... + valores<Ts>);
template <class T>
constexpr std::size_t valores<std::optional<T>> = 1 + valores<T>;
