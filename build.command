#!/bin/bash
cd "$(dirname "$0")"
node src/make.js
read -n 1 -s -r -p "Press any key to close"
