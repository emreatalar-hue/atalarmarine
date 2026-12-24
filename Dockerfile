# atalarmarine.com: durağan site, Easypanel'de tek konteyner.
# Hem 80 hem 3000 dinlenir; Easypanel'deki alan adı ayarı hangisini gösterirse çalışır.
FROM nginx:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY public /usr/share/nginx/html
EXPOSE 80 3000
HEALTHCHECK --interval=60s --timeout=5s --start-period=5s CMD wget -qO /dev/null http://127.0.0.1/saglik || exit 1
