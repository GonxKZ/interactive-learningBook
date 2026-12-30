cmake_minimum_required(VERSION 3.28)
project(particulas CXX)
set(CMAKE_CXX_STANDARD 23)

add_executable(particulas principal.cpp fisica.cpp)
target_sources(particulas PUBLIC
  FILE_SET CXX_MODULES FILES fisica.cppm)
