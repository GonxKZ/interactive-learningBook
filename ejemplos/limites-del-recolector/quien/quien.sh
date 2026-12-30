# Apunta de vez en cuando un objeto que se crea y, al acabar, busca quién lo tiene.
java -XX:+UseG1GC -Xlog:disable -Xlog:all=error -XX:StartFlightRecording:filename=g.jfr,settings=profile,path-to-gc-roots=true Tienda
jfr print --events OldObjectSample g.jfr | awk '/byte\[10000\]$/ {p = 1} p {print} /Class Name: Tienda/ {if (p) exit}'
