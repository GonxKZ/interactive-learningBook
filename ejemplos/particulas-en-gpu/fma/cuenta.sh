# Las instrucciones de coma flotante del PTX, con la opción que se le pase
nvcc -arch=sm_89 $1 -ptx -o - fuerza.cu | grep -oE '(fma|mul|add|sub)\.[a-z.]*f32.*' | tr '\t' ' '
