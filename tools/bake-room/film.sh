#!/bin/sh
# Puts the pictures from bake.cjs together into what the page loads.
# usage: film.sh <wide|tall> <folder of frames> <start.png> <table.png> <moments/the-beginning/room>
set -e
name=$1 frames=$2 start=$3 table=$4 out=$5
mkdir -p "$out"
ffmpeg -v error -y -framerate 60 -i "$frames/%05d.jpg" -an -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -crf 21 -g 120 -bf 2 -profile:v high \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$out/$name-walk.mp4"
ffmpeg -v error -y -i "$start" -q:v 2 -pix_fmt yuvj444p "$out/$name-start.jpg"
ffmpeg -v error -y -i "$table" -vf "crop=iw:ih*2/3:0:0" -q:v 3 "$out/$name-table.jpg"
ls -l "$out/$name"-*
# and the view through the door, once for both: ffmpeg -i door.png -q:v 2 -pix_fmt yuvj444p "$out/door.jpg"
