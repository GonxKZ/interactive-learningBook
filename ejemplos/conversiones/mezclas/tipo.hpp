#pragma once
#include <print>

template <class T> constexpr char const* nombre = "?";
template <> constexpr char const* nombre<bool> = "bool";
template <> constexpr char const* nombre<char> = "char";
template <> constexpr char const* nombre<short> = "short";
template <> constexpr char const* nombre<int> = "int";
template <> constexpr char const* nombre<unsigned> = "unsigned";
template <> constexpr char const* nombre<long> = "long";
template <> constexpr char const* nombre<unsigned long> = "unsigned long";
template <> constexpr char const* nombre<float> = "float";
template <> constexpr char const* nombre<double> = "double";

#define VER(e) \
    std::println("{:<18}{:<15}{}", #e, nombre<decltype(e)>, e)
