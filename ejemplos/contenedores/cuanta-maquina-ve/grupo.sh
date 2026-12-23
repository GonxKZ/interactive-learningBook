# Escribe la carpeta del grupo de control en el que está este proceso.
# Fuera del banco de pruebas bastaría con: echo "/sys/fs/cgroup$(cut -d: -f3- /proc/self/cgroup)"
dirname "$(grep -rslx --include=cgroup.procs $$ /sys/fs/cgroup/user.slice)"
