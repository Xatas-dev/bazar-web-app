# Stage 1: Builder
FROM node:20-alpine AS builder

WORKDIR /app

# Копируем package.json
COPY package*.json ./

# !!! ИЗМЕНЕНИЕ ЗДЕСЬ: используем install вместо ci !!!
RUN npm install

# Копируем исходный код
COPY . .

# Собираем
RUN npm run build

# Stage 2: Production
FROM nginxinc/nginx-unprivileged:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]