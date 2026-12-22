./cuenta &
sleep 0.2
kill -STOP $!
for i in 1 2 3 4 5; do kill -USR1 $!; done
kill -CONT $!
sleep 0.2
kill -TERM $!
wait
