FROM node:24-bookworm-slim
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
