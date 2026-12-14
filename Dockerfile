FROM node:24-bookworm-slim AS common
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv make g++ libudev-dev libusb-1.0-0-dev fonts-dejavu-core fonts-dejavu-extra ca-certificates unzip git && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY scripts/servoom-requirements.txt /tmp/servoom-requirements.txt
RUN python3 -m venv /opt/servoom && /opt/servoom/bin/pip install --no-cache-dir -r /tmp/servoom-requirements.txt
RUN /opt/servoom/bin/pip install --no-cache-dir --no-deps opencv-python-headless==5.1.0.95
ENV TG_V3_PYTHON=/opt/servoom/bin/python
COPY . .
RUN mkdir -p data uploads
ENV PORT=47802
EXPOSE 47802
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://'+(process.env.TG_BIND_ADDRESS||'127.0.0.1')+':47802/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]

FROM common AS graphics
RUN apt-get update && apt-get install -y --no-install-recommends libegl-dev libgles-dev && rm -rf /var/lib/apt/lists/*
FROM graphics AS gpu
RUN g++ -O3 -shared -fPIC -I/usr/local/include/node renderer/egl.cc -o renderer/egl.node -lEGL -lGLESv2
ENV TG_RENDER_BACKEND=gpu

FROM common AS cpu
ENV TG_RENDER_BACKEND=cpu
