# Builds KubeDesk for Linux (AppImage and .deb) inside a container, without installing anything on your computer.
#
#   docker build --target out --output dist-linux .
#
# The packages end up in the dist-linux/ folder.
# On ARM Macs (Apple Silicon) add --platform linux/amd64 if you want x64 packages,
# or leave it as is to get arm64 packages.

FROM node:22-bookworm AS build

# Tools to build node-pty (the terminal): Python with distutils, make, g++
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-distutils make g++ \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependencies first, so Docker reuses them when only the code changes
COPY package.json package-lock.json ./
COPY scripts ./scripts
COPY app ./app
RUN npm ci

COPY . .
RUN npx electron-builder --linux AppImage deb --publish never

# Final stage: contains only the packages, to extract with --output
FROM scratch AS out
COPY --from=build /app/dist/*.AppImage /app/dist/*.deb /
