set debuginfod enabled off
break sigue.c:6
run
watch -l sigo->x if sigo->x > 30
continue
backtrace
print cual
print mundo[cual].id
