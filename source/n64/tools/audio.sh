#!/bin/bash
A=/opt/libdragon/bin/audioconv64; W=/root/work/wav; O=/home/claude/lk64/filesystem/snd; mkdir -p $O
for i in 0{0..9} {10..15} {28..39}; do $A -o $O --wav-resample 22050 --wav-compress 1 --wav-loop true $W/$i.wav & [ $(jobs -r | wc -l) -ge 2 ] && wait -n; done; wait
for i in {16..24} {40..81} {82..92} {95..111} {120..129}; do L=false; case $i in 17|18|19|23|89|103|104) L=true;; esac
 [ -f $W/$i.wav ] && $A -o $O --wav-mono --wav-resample 22050 --wav-compress 1 --wav-loop $L $W/$i.wav; done
du -sh $O; ls $O | wc -l
