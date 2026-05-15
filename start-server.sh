#!/bin/bash
cd /Users/rikaisho/Desktop/m3/m3
export PATH="/Users/rikaisho/.nvm/versions/node/v22.22.0/bin:$PATH"
node node_modules/next/dist/bin/next dev --port 3000 > /tmp/m3-dev-server.log 2>&1
