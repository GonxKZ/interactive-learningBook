cmake_minimum_required(VERSION 3.28)
project(particulas C)

add_executable(particulas principal.c fisica.c)
target_link_libraries(particulas PRIVATE m)
