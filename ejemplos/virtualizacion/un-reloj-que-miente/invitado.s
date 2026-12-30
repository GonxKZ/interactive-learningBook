.code16
    mov $9, %al      # 9 es «el año» en la lista del reloj
    out %al, $0x70   # dice qué quiere leer
    in  $0x71, %al   # y lo lee
    mov %al, 100     # se lo guarda en su memoria
    hlt              # y se duerme
